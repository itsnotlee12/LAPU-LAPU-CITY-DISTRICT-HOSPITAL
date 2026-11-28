/* =============================================================
   HOSPITAL WEBSITE — SINGLETON DESIGN PATTERN (singleton.js)
   Implements the `AppointmentManager` Singleton class that ensures
   only one instance exists per page and coordinates all patient
   appointment operations, authentication state, and statistics.

   Required Methods Implemented:
   - AppointmentManager.getInstance()
   - addAppointment(appointmentDetails)
   - getAppointments(filters)
   - cancelAppointment(appointmentId, reason)
   - rescheduleAppointment(appointmentId, newPreferredDate)
   - getStatistics()
   ============================================================= */

class AppointmentManager {
  static #instance = null;
  static #isCreatingInstance = false;

  #dbSingleton = null;
  #appointmentsCache = [];
  #currentUser = null;
  #currentProfile = null;
  #subscribers = new Set();

  constructor() {
    if (!AppointmentManager.#isCreatingInstance) {
      throw new Error(
        "AppointmentManager is a Singleton. Use AppointmentManager.getInstance() instead of new AppointmentManager()."
      );
    }
    this.#dbSingleton = window.SupabaseClientSingleton.getInstance();
    this.#setupAuthListener();
  }

  /**
   * Returns the single shared instance of AppointmentManager on the page.
   * @returns {AppointmentManager}
   */
  static getInstance() {
    if (!AppointmentManager.#instance) {
      AppointmentManager.#isCreatingInstance = true;
      AppointmentManager.#instance = new AppointmentManager();
      AppointmentManager.#isCreatingInstance = false;
    }
    return AppointmentManager.#instance;
  }

  /**
   * Returns the underlying Supabase client from SupabaseClientSingleton.
   */
  #getClient() {
    return this.#dbSingleton.getClient();
  }

  /**
   * Listens for authentication state changes and clears cached records on sign-out
   * so one patient's records can never leak to another session.
   */
  #setupAuthListener() {
    const client = this.#getClient();
    if (client && client.auth && typeof client.auth.onAuthStateChange === "function") {
      client.auth.onAuthStateChange((event, session) => {
        const nextUser = session && session.user ? session.user : null;
        const previousUserId = this.#currentUser ? this.#currentUser.id : null;
        const nextUserId = nextUser ? nextUser.id : null;

        this.#currentUser = nextUser;
        if (!nextUser || previousUserId !== nextUserId) {
          this.#appointmentsCache = [];
          this.#currentProfile = null;
        }
        this.#notifySubscribers({ event, user: this.#currentUser });
      });
    }
  }

  /**
   * Subscribes UI components to appointment or auth state updates.
   * @param {Function} listener
   * @returns {Function} Unsubscribe callback
   */
  subscribe(listener) {
    if (typeof listener === "function") {
      this.#subscribers.add(listener);
    }
    return () => {
      this.#subscribers.delete(listener);
    };
  }

  #notifySubscribers(payload = {}) {
    this.#subscribers.forEach((listener) => {
      try {
        listener(payload);
      } catch (err) {
        console.error("AppointmentManager subscriber error:", err);
      }
    });
  }

  /**
   * Normalizes a database appointment row into a consistent frontend object.
   * @param {Object} row
   */
  #normalizeRecord(row) {
    if (!row) return null;
    const instructions = Array.isArray(row.preparation_instructions)
      ? row.preparation_instructions
      : Array.isArray(row.preparationInstructions)
        ? row.preparationInstructions
        : [];
    return {
      id: row.id,
      userId: row.user_id || row.userId || null,
      referenceNumber: row.reference_number || row.referenceNumber || "",
      patientName: row.patient_name || row.patientName || "",
      patientAge: Number(row.patient_age ?? row.patientAge ?? 0),
      patientContact: row.patient_contact || row.patientContact || "",
      department: row.department || "",
      visitType: row.visit_type || row.visitType || "",
      categoryCode: row.category_code || row.categoryCode || "GEN",
      preferredDate: row.preferred_date || row.preferredDate || row.date || "",
      status: row.status || "Pending",
      preparationTitle: row.preparation_title || row.preparationTitle || "Visit Preparation Guidelines",
      preparationInstructions: instructions,
      estimatedDuration: row.estimated_duration || row.estimatedDuration || "30–45 minutes",
      locationWing: row.location_wing || row.locationWing || "Main Outpatient Wing",
      priorityNote: row.priority_note || row.priorityNote || "",
      createdAt: row.created_at || row.createdAt || new Date().toISOString(),
      updatedAt: row.updated_at || row.updatedAt || new Date().toISOString()
    };
  }

  /* =============================================================
     PATIENT AUTHENTICATION & PROFILE MANAGEMENT
     ============================================================= */

  /**
   * Restores or fetches the current authenticated patient session.
   */
  async getCurrentPatient() {
    const client = this.#getClient();
    const { data, error } = await client.auth.getSession();
    if (error || !data || !data.session || !data.session.user) {
      this.#currentUser = null;
      this.#currentProfile = null;
      return null;
    }

    this.#currentUser = data.session.user;
    const meta = this.#currentUser.user_metadata || {};

    try {
      const { data: profileData } = await client
        .from(window.SUPABASE_CONFIG.profileTableName)
        .select("*")
        .eq("id", this.#currentUser.id)
        .maybeSingle();

      if (profileData) {
        this.#currentProfile = profileData;
      }
    } catch (_err) {
      // Fallback to user_metadata if profile table query fails
    }

    return {
      id: this.#currentUser.id,
      email: this.#currentUser.email,
      fullName:
        (this.#currentProfile && this.#currentProfile.full_name) ||
        meta.full_name ||
        this.#currentUser.email.split("@")[0],
      contactNumber:
        (this.#currentProfile && this.#currentProfile.contact_number) ||
        meta.contact_number ||
        ""
    };
  }

  /**
   * Registers a new patient account via Supabase Auth.
   * @param {Object} params
   */
  async registerPatient({ fullName, email, contactNumber, password }) {
    const cleanName = String(fullName || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanContact = String(contactNumber || "").trim();

    if (cleanName.length < 2) {
      throw new Error("Please enter your full name (at least 2 characters).");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error("Please enter a valid email address.");
    }
    if (cleanContact && !/^09\d{9}$/.test(cleanContact)) {
      throw new Error("Enter an 11-digit PH mobile number starting with 09.");
    }
    if (!password || String(password).length < 6) {
      throw new Error("Password must be at least 6 characters long.");
    }

    const client = this.#getClient();
    const { data, error } = await client.auth.signUp({
      email: cleanEmail,
      password: String(password),
      options: {
        data: {
          full_name: cleanName,
          contact_number: cleanContact
        }
      }
    });

    if (error) {
      throw new Error(error.message || "Unable to complete registration.");
    }

    if (data && data.user) {
      this.#currentUser = data.user;
      try {
        await client.from(window.SUPABASE_CONFIG.profileTableName).upsert({
          id: data.user.id,
          full_name: cleanName,
          email: cleanEmail,
          contact_number: cleanContact
        }).select().single();
      } catch (_err) {
        // Trigger in schema.sql also handles profile creation on live Supabase
      }
    }

    const patient = await this.getCurrentPatient();
    return {
      user: data ? data.user : null,
      session: data ? data.session : null,
      patient
    };
  }

  /**
   * Signs in an existing patient with email and password.
   * @param {Object} params
   */
  async signInPatient({ email, password }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error("Please enter both your email address and password.");
    }

    const client = this.#getClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: cleanEmail,
      password: String(password)
    });

    if (error) {
      throw new Error(error.message || "Invalid login credentials.");
    }

    this.#currentUser = data.user;
    this.#appointmentsCache = [];
    const patient = await this.getCurrentPatient();
    await this.getAppointments();
    return patient;
  }

  /**
   * Logs out the authenticated patient and purges in-memory appointment cache.
   */
  async signOutPatient() {
    const client = this.#getClient();
    const { error } = await client.auth.signOut();
    this.#currentUser = null;
    this.#currentProfile = null;
    this.#appointmentsCache = [];
    this.#notifySubscribers({ event: "SIGNED_OUT", user: null });
    if (error) {
      throw new Error(error.message || "Error signing out.");
    }
    return true;
  }

  /* =============================================================
     REQUIRED SINGLETON METHODS FOR APPOINTMENT MANAGEMENT
     ============================================================= */

  /**
   * 1. addAppointment(details)
   * Uses the Factory Method pattern (`getAppointmentCreatorForDepartment`)
   * to construct the department-specific appointment product, associates it
   * with the authenticated patient's user_id (if signed in), and saves it.
   *
   * @param {Object} details
   * @returns {Promise<{appointment: Object, persistedToDatabase: boolean}>}
   */
  async addAppointment(details) {
    const creator = window.getAppointmentCreatorForDepartment(details.department);
    const appointmentProduct = creator.buildAppointment(details);
    const summary = appointmentProduct.toSummaryObject();

    const patient = await this.getCurrentPatient();
    if (!patient) {
      // Guest preview mode: returns the Factory-constructed appointment preview
      // without storing sensitive records for unauthenticated users.
      return {
        appointment: {
          ...summary,
          id: null,
          userId: null,
          status: "Preview Only"
        },
        persistedToDatabase: false
      };
    }

    const client = this.#getClient();
    const dbRecord = appointmentProduct.toDatabaseRecord(patient.id);

    const { data, error } = await client
      .from(window.SUPABASE_CONFIG.tableName)
      .insert(dbRecord)
      .select()
      .single();

    if (error) {
      throw new Error(error.message || "Could not save appointment to the database.");
    }

    const normalized = this.#normalizeRecord(data);
    this.#appointmentsCache = [normalized, ...this.#appointmentsCache.filter((item) => item.id !== normalized.id)];
    this.#notifySubscribers({ event: "APPOINTMENT_ADDED", appointment: normalized });

    return {
      appointment: normalized,
      persistedToDatabase: true
    };
  }

  /**
   * 2. getAppointments(filters)
   * Retrieves the authenticated patient's appointment history from Supabase
   * (enforcing user_id matching and RLS), with optional search and status filters.
   *
   * @param {Object} options
   * @returns {Promise<Array<Object>>}
   */
  async getAppointments(options = {}) {
    const {
      status = "All",
      department = "All",
      search = "",
      forceRefresh = true
    } = options;

    const patient = await this.getCurrentPatient();
    if (!patient) {
      this.#appointmentsCache = [];
      return [];
    }

    if (forceRefresh || this.#appointmentsCache.length === 0) {
      const client = this.#getClient();
      const { data, error } = await client
        .from(window.SUPABASE_CONFIG.tableName)
        .select("*")
        .eq("user_id", patient.id)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(error.message || "Failed to load your appointments.");
      }

      // Client-side defense-in-depth verification alongside PostgreSQL RLS
      this.#appointmentsCache = (data || [])
        .filter((row) => row.user_id === patient.id)
        .map((row) => this.#normalizeRecord(row));
    }

    const query = String(search || "").trim().toLowerCase();

    return this.#appointmentsCache.filter((item) => {
      const matchesStatus =
        !status || status === "All" || item.status.toLowerCase() === String(status).toLowerCase();
      const matchesDepartment =
        !department || department === "All" || item.department === department;
      const matchesSearch =
        !query ||
        item.referenceNumber.toLowerCase().includes(query) ||
        item.department.toLowerCase().includes(query) ||
        item.visitType.toLowerCase().includes(query) ||
        item.patientName.toLowerCase().includes(query);

      return matchesStatus && matchesDepartment && matchesSearch;
    });
  }

  /**
   * 3. cancelAppointment(appointmentId)
   * Cancels an active appointment belonging to the authenticated patient.
   *
   * @param {string} appointmentId
   * @returns {Promise<Object>}
   */
  async cancelAppointment(appointmentId) {
    if (!appointmentId) {
      throw new Error("Appointment ID is required to cancel an appointment.");
    }

    const patient = await this.getCurrentPatient();
    if (!patient) {
      throw new Error("You must be signed in to cancel an appointment.");
    }

    const existing = this.#appointmentsCache.find((item) => item.id === appointmentId);
    if (existing && existing.userId !== patient.id) {
      throw new Error("Unauthorized action: You can only cancel your own appointments.");
    }
    if (existing && existing.status === "Cancelled") {
      throw new Error("This appointment has already been cancelled.");
    }

    const client = this.#getClient();
    const { data, error } = await client
      .from(window.SUPABASE_CONFIG.tableName)
      .update({ status: "Cancelled" })
      .eq("id", appointmentId)
      .eq("user_id", patient.id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message || "Unable to cancel this appointment.");
    }

    const updated = this.#normalizeRecord(data);
    this.#appointmentsCache = this.#appointmentsCache.map((item) =>
      item.id === updated.id ? updated : item
    );
    this.#notifySubscribers({ event: "APPOINTMENT_CANCELLED", appointment: updated });
    return updated;
  }

  /**
   * 4. rescheduleAppointment(appointmentId, newPreferredDate)
   * Updates the preferred date of an appointment owned by the authenticated patient.
   *
   * @param {string} appointmentId
   * @param {string} newPreferredDate - YYYY-MM-DD future date string
   * @returns {Promise<Object>}
   */
  async rescheduleAppointment(appointmentId, newPreferredDate) {
    if (!appointmentId) {
      throw new Error("Appointment ID is required to reschedule.");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(newPreferredDate || ""))) {
      throw new Error("Please select a valid date in YYYY-MM-DD format.");
    }

    const chosenDate = new Date(newPreferredDate + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (Number.isNaN(chosenDate.getTime()) || chosenDate <= today) {
      throw new Error("Please choose a future date from tomorrow onward.");
    }

    const patient = await this.getCurrentPatient();
    if (!patient) {
      throw new Error("You must be signed in to reschedule an appointment.");
    }

    const existing = this.#appointmentsCache.find((item) => item.id === appointmentId);
    if (existing && existing.userId !== patient.id) {
      throw new Error("Unauthorized action: You can only reschedule your own appointments.");
    }
    if (existing && existing.status === "Cancelled") {
      throw new Error("Cancelled appointments cannot be rescheduled. Please create a new request.");
    }

    const client = this.#getClient();
    const { data, error } = await client
      .from(window.SUPABASE_CONFIG.tableName)
      .update({
        preferred_date: newPreferredDate,
        status: "Rescheduled"
      })
      .eq("id", appointmentId)
      .eq("user_id", patient.id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message || "Unable to reschedule this appointment.");
    }

    const updated = this.#normalizeRecord(data);
    this.#appointmentsCache = this.#appointmentsCache.map((item) =>
      item.id === updated.id ? updated : item
    );
    this.#notifySubscribers({ event: "APPOINTMENT_RESCHEDULED", appointment: updated });
    return updated;
  }

  /**
   * 5. getStatistics()
   * Calculates patient-specific appointment statistics from the authenticated
   * patient's records (total, active/pending, rescheduled, cancelled, and next visit).
   *
   * @returns {Object}
   */
  getStatistics() {
    const records = this.#appointmentsCache || [];
    const total = records.length;
    const pending = records.filter((item) => item.status === "Pending" || item.status === "Confirmed").length;
    const rescheduled = records.filter((item) => item.status === "Rescheduled").length;
    const cancelled = records.filter((item) => item.status === "Cancelled").length;
    const activeCount = pending + rescheduled;

    const todayIso = new Date().toISOString().slice(0, 10);
    const upcomingRecords = records
      .filter((item) => item.status !== "Cancelled" && item.preferredDate >= todayIso)
      .sort((a, b) => (a.preferredDate < b.preferredDate ? -1 : a.preferredDate > b.preferredDate ? 1 : 0));

    return {
      total,
      pending,
      rescheduled,
      cancelled,
      activeCount,
      nextUpcomingDate: upcomingRecords.length > 0 ? upcomingRecords[0].preferredDate : null,
      nextUpcomingDepartment: upcomingRecords.length > 0 ? upcomingRecords[0].department : null
    };
  }
}

window.AppointmentManager = AppointmentManager;
