/* =============================================================
   HOSPITAL WEBSITE — SUPABASE CONFIGURATION & SINGLETON DB CLIENT
   Manages the database connection using a Singleton client wrapper.
   Never store or expose the Supabase service_role secret key here.
   Only the public anon key and project URL are used on the frontend,
   protected by PostgreSQL Row Level Security (RLS) in schema.sql.
   ============================================================= */

const SUPABASE_CONFIG = Object.freeze({
  // Replace with your Supabase Project URL and public Anon Key from:
  // Supabase Dashboard -> Project Settings -> API
  url: window.HOSPITAL_SUPABASE_URL || "https://mombhfdvihndiurrewza.supabase.co",
  anonKey: window.HOSPITAL_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1vbWJoZmR2aWhuZGl1cnJld3phIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NDM1MTAsImV4cCI6MjExMTMxOTUxMH0.gg0JL3vQQlhs61_Qn6Jk0uBHPf45un_8RJIp3oFnxVY",
  tableName: "appointments",
  profileTableName: "patient_profiles"
});

/**
 * Checks whether real Supabase project credentials have been configured.
 * @param {string} url
 * @param {string} anonKey
 * @returns {boolean}
 */
function hasValidSupabaseCredentials(url, anonKey) {
  if (!url || !anonKey) return false;
  const trimmedUrl = String(url).trim();
  const trimmedKey = String(anonKey).trim();
  if (
    trimmedUrl === "" ||
    trimmedKey === "" ||
    trimmedUrl.includes("your-project-id.supabase.co") ||
    trimmedKey === "your-public-anon-key"
  ) {
    return false;
  }
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(trimmedUrl) || /^https?:\/\/localhost(:\d+)?/i.test(trimmedUrl);
}

/**
 * In-Memory RLS-Enforcing Supabase Simulator
 * Used automatically when live Supabase credentials or network access are unavailable
 * so the application works out-of-the-box for offline evaluation while strictly enforcing
 * user_id Row Level Security (RLS) rules and never using localStorage for appointment records.
 */
function createInMemorySupabaseGateway() {
  const usersByEmail = new Map();
  const profilesById = new Map();
  const appointmentsById = new Map();
  const authListeners = new Set();
  let activeSession = null;

  function generateUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function notifyAuthChange(eventName) {
    const snapshot = activeSession ? JSON.parse(JSON.stringify(activeSession)) : null;
    authListeners.forEach(function (callback) {
      try {
        callback(eventName, snapshot);
      } catch (err) {
        console.error("Auth listener error:", err);
      }
    });
  }

  return {
    __isInMemoryGateway: true,
    auth: {
      async getSession() {
        return {
          data: { session: activeSession ? JSON.parse(JSON.stringify(activeSession)) : null },
          error: null
        };
      },
      async getUser() {
        return {
          data: { user: activeSession ? JSON.parse(JSON.stringify(activeSession.user)) : null },
          error: null
        };
      },
      onAuthStateChange(callback) {
        if (typeof callback === "function") {
          authListeners.add(callback);
        }
        return {
          data: {
            subscription: {
              unsubscribe() {
                authListeners.delete(callback);
              }
            }
          }
        };
      },
      async signUp({ email, password, options }) {
        const cleanEmail = String(email || "").trim().toLowerCase();
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return { data: { user: null, session: null }, error: { message: "Please enter a valid email address." } };
        }
        if (!password || String(password).length < 6) {
          return { data: { user: null, session: null }, error: { message: "Password must be at least 6 characters long." } };
        }
        if (usersByEmail.has(cleanEmail)) {
          return { data: { user: null, session: null }, error: { message: "An account with this email already exists. Please sign in instead." } };
        }

        const meta = (options && options.data) || {};
        const userId = generateUuid();
        const nowIso = new Date().toISOString();
        const userRecord = {
          id: userId,
          email: cleanEmail,
          password: String(password),
          user_metadata: {
            full_name: meta.full_name || cleanEmail.split("@")[0],
            contact_number: meta.contact_number || ""
          },
          created_at: nowIso
        };

        usersByEmail.set(cleanEmail, userRecord);
        profilesById.set(userId, {
          id: userId,
          full_name: userRecord.user_metadata.full_name,
          email: cleanEmail,
          contact_number: userRecord.user_metadata.contact_number,
          created_at: nowIso,
          updated_at: nowIso
        });

        const publicUser = {
          id: userRecord.id,
          email: userRecord.email,
          user_metadata: { ...userRecord.user_metadata },
          created_at: userRecord.created_at
        };
        activeSession = {
          access_token: "sim-jwt-" + userId,
          user: publicUser
        };
        notifyAuthChange("SIGNED_IN");
        return { data: { user: publicUser, session: activeSession }, error: null };
      },
      async signInWithPassword({ email, password }) {
        const cleanEmail = String(email || "").trim().toLowerCase();
        const existing = usersByEmail.get(cleanEmail);
        if (!existing || existing.password !== String(password)) {
          return {
            data: { user: null, session: null },
            error: { message: "Invalid email or password. Please check your credentials or register a new patient account." }
          };
        }
        const publicUser = {
          id: existing.id,
          email: existing.email,
          user_metadata: { ...existing.user_metadata },
          created_at: existing.created_at
        };
        activeSession = {
          access_token: "sim-jwt-" + existing.id,
          user: publicUser
        };
        notifyAuthChange("SIGNED_IN");
        return { data: { user: publicUser, session: activeSession }, error: null };
      },
      async signOut() {
        activeSession = null;
        notifyAuthChange("SIGNED_OUT");
        return { error: null };
      }
    },
    from(tableName) {
      const currentUid = activeSession && activeSession.user ? activeSession.user.id : null;

      if (tableName === SUPABASE_CONFIG.profileTableName) {
        return {
          select() {
            return {
              eq(col, val) {
                return {
                  async maybeSingle() {
                    if (!currentUid || (col === "id" && val !== currentUid)) {
                      return { data: null, error: { message: "RLS Policy Violation: Unauthorized profile access." } };
                    }
                    const profile = profilesById.get(currentUid) || null;
                    return { data: profile ? { ...profile } : null, error: null };
                  }
                };
              }
            };
          },
          upsert(payload) {
            return {
              select() {
                return {
                  async single() {
                    if (!currentUid || payload.id !== currentUid) {
                      return { data: null, error: { message: "RLS Policy Violation: Cannot modify another patient's profile." } };
                    }
                    const updated = {
                      ...profilesById.get(currentUid),
                      ...payload,
                      updated_at: new Date().toISOString()
                    };
                    profilesById.set(currentUid, updated);
                    return { data: { ...updated }, error: null };
                  }
                };
              }
            };
          }
        };
      }

      if (tableName === SUPABASE_CONFIG.tableName) {
        return {
          select() {
            const filters = [];
            let sortField = "created_at";
            let sortAsc = false;

            const queryBuilder = {
              eq(col, val) {
                filters.push(function (row) {
                  return row[col] === val;
                });
                return queryBuilder;
              },
              order(col, opts) {
                sortField = col;
                sortAsc = Boolean(opts && opts.ascending);
                return queryBuilder;
              },
              then(resolve, reject) {
                if (!currentUid) {
                  return Promise.resolve({
                    data: [],
                    error: { message: "Authentication required to query appointments." }
                  }).then(resolve, reject);
                }
                // Enforce PostgreSQL RLS SELECT policy: auth.uid() = user_id
                let rows = Array.from(appointmentsById.values()).filter(function (row) {
                  return row.user_id === currentUid;
                });
                filters.forEach(function (fn) {
                  rows = rows.filter(fn);
                });
                rows.sort(function (a, b) {
                  const av = a[sortField] || "";
                  const bv = b[sortField] || "";
                  if (av < bv) return sortAsc ? -1 : 1;
                  if (av > bv) return sortAsc ? 1 : -1;
                  return 0;
                });
                const cloned = rows.map(function (r) {
                  return JSON.parse(JSON.stringify(r));
                });
                return Promise.resolve({ data: cloned, error: null }).then(resolve, reject);
              }
            };
            return queryBuilder;
          },
          insert(payload) {
            const recordInput = Array.isArray(payload) ? payload[0] : payload;
            return {
              select() {
                return {
                  async single() {
                    if (!currentUid) {
                      return { data: null, error: { message: "RLS Policy Violation: You must be signed in to book an appointment." } };
                    }
                    const targetUserId = recordInput.user_id || currentUid;
                    if (targetUserId !== currentUid) {
                      return {
                        data: null,
                        error: { message: "RLS Policy Violation: Cannot insert an appointment for another user_id." }
                      };
                    }
                    const nowIso = new Date().toISOString();
                    const savedRecord = {
                      id: generateUuid(),
                      user_id: currentUid,
                      reference_number: recordInput.reference_number,
                      patient_name: recordInput.patient_name,
                      patient_age: Number(recordInput.patient_age),
                      patient_contact: recordInput.patient_contact,
                      department: recordInput.department,
                      visit_type: recordInput.visit_type,
                      category_code: recordInput.category_code || "GEN",
                      preferred_date: recordInput.preferred_date,
                      status: recordInput.status || "Pending",
                      preparation_title: recordInput.preparation_title || "Standard Visit Preparation",
                      preparation_instructions: Array.isArray(recordInput.preparation_instructions)
                        ? [...recordInput.preparation_instructions]
                        : [],
                      estimated_duration: recordInput.estimated_duration || "30–45 minutes",
                      location_wing: recordInput.location_wing || "Main Outpatient Wing",
                      priority_note: recordInput.priority_note || "",
                      created_at: nowIso,
                      updated_at: nowIso
                    };
                    appointmentsById.set(savedRecord.id, savedRecord);
                    return { data: JSON.parse(JSON.stringify(savedRecord)), error: null };
                  }
                };
              }
            };
          },
          update(updates) {
            const filters = {};
            const updateBuilder = {
              eq(col, val) {
                filters[col] = val;
                return updateBuilder;
              },
              select() {
                return {
                  async single() {
                    if (!currentUid) {
                      return { data: null, error: { message: "RLS Policy Violation: Authentication required." } };
                    }
                    const targetId = filters.id;
                    const existing = appointmentsById.get(targetId);
                    // Enforce RLS UPDATE policy: auth.uid() = user_id
                    if (!existing || existing.user_id !== currentUid) {
                      return {
                        data: null,
                        error: { message: "RLS Policy Violation: You can only modify your own appointments." }
                      };
                    }
                    if (filters.user_id && filters.user_id !== currentUid) {
                      return {
                        data: null,
                        error: { message: "RLS Policy Violation: Cross-patient update denied." }
                      };
                    }
                    const updatedRecord = {
                      ...existing,
                      ...updates,
                      user_id: existing.user_id,
                      updated_at: new Date().toISOString()
                    };
                    appointmentsById.set(targetId, updatedRecord);
                    return { data: JSON.parse(JSON.stringify(updatedRecord)), error: null };
                  }
                };
              }
            };
            return updateBuilder;
          }
        };
      }

      throw new Error("Unsupported table: " + tableName);
    }
  };
}

/**
 * SINGLETON DATABASE CLIENT
 * Ensures only one Supabase client connection instance exists across the application.
 */
class SupabaseClientSingleton {
  static #instance = null;
  static #allowConstruction = false;

  #client = null;
  #isLiveSupabase = false;

  constructor() {
    if (!SupabaseClientSingleton.#allowConstruction) {
      throw new Error("Use SupabaseClientSingleton.getInstance() instead of new.");
    }
    this.#initializeClient();
  }

  #initializeClient() {
    let customUrl = SUPABASE_CONFIG.url;
    let customKey = SUPABASE_CONFIG.anonKey;

    try {
      const savedUrl = window.sessionStorage.getItem("llcdh_supabase_url");
      const savedKey = window.sessionStorage.getItem("llcdh_supabase_anon_key");
      if (savedUrl && savedKey) {
        customUrl = savedUrl;
        customKey = savedKey;
      }
    } catch (_err) {
      // Ignore sessionStorage restrictions if any
    }

    const canConnectLive =
      hasValidSupabaseCredentials(customUrl, customKey) &&
      typeof window.supabase !== "undefined" &&
      typeof window.supabase.createClient === "function";

    if (canConnectLive) {
      this.#client = window.supabase.createClient(customUrl, customKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
      this.#isLiveSupabase = true;
    } else {
      this.#client = createInMemorySupabaseGateway();
      this.#isLiveSupabase = false;
    }
  }

  /**
   * Returns the single shared instance of SupabaseClientSingleton.
   * @returns {SupabaseClientSingleton}
   */
  static getInstance() {
    if (!SupabaseClientSingleton.#instance) {
      SupabaseClientSingleton.#allowConstruction = true;
      SupabaseClientSingleton.#instance = new SupabaseClientSingleton();
      SupabaseClientSingleton.#allowConstruction = false;
    }
    return SupabaseClientSingleton.#instance;
  }

  /**
   * Returns the active Supabase client (live or RLS-enforcing gateway).
   */
  getClient() {
    return this.#client;
  }

  /**
   * Returns true when connected to a live Supabase PostgreSQL project.
   * @returns {boolean}
   */
  isLiveConnection() {
    return this.#isLiveSupabase;
  }

  /**
   * Allows runtime reconfiguration of Supabase URL and public Anon Key.
   * @param {string} url
   * @param {string} anonKey
   */
  configureConnection(url, anonKey) {
    if (!hasValidSupabaseCredentials(url, anonKey)) {
      throw new Error("Please provide a valid Supabase Project URL and public Anon Key.");
    }
    try {
      window.sessionStorage.setItem("llcdh_supabase_url", url.trim());
      window.sessionStorage.setItem("llcdh_supabase_anon_key", anonKey.trim());
    } catch (_err) {
      // Ignore storage error
    }
    this.#initializeClient();
    return this.#isLiveSupabase;
  }
}

window.SUPABASE_CONFIG = SUPABASE_CONFIG;
window.SupabaseClientSingleton = SupabaseClientSingleton;
