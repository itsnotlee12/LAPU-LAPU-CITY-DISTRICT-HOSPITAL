/* =============================================================
   HOSPITAL WEBSITE — FACTORY METHOD DESIGN PATTERN (factory.js)
   Implements the Factory Method Pattern for hospital appointment
   creation and department-specific patient preparation instructions.

   Structure:
   - Product Hierarchy:
     * HospitalAppointment (Base Product)
     * ConsultationAppointment (Concrete Product)
     * LaboratoryAppointment (Concrete Product)
     * PediatricAppointment (Concrete Product)
     * MaternalAppointment (Concrete Product)
     * SocialServiceAppointment (Concrete Product)
   - Creator Hierarchy:
     * AppointmentCreator (Abstract Base Creator with factory method createAppointment())
     * ConsultationCreator (Concrete Creator)
     * LaboratoryCreator (Concrete Creator)
     * PediatricCreator (Concrete Creator)
     * MaternalCreator (Concrete Creator)
     * SocialServiceCreator (Concrete Creator)
   ============================================================= */

/**
 * Generates a unique, human-readable hospital reference number.
 * Format: LLCDH-YYYY-<CAT>-<4-CHAR-ALPHANUMERIC>
 * @param {string} categoryCode
 * @returns {string}
 */
function generateReferenceNumber(categoryCode) {
  const year = new Date().getFullYear();
  const prefix = String(categoryCode || "GEN").toUpperCase();
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let token = "";
  for (let i = 0; i < 5; i += 1) {
    token += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return `LLCDH-${year}-${prefix}-${token}`;
}

/* =============================================================
   1. PRODUCT HIERARCHY
   ============================================================= */

/**
 * Base Product Class: HospitalAppointment
 */
class HospitalAppointment {
  constructor(details = {}) {
    this.patientName = String(details.patientName || "").trim();
    this.patientAge = Number(details.patientAge || 0);
    this.patientContact = String(details.patientContact || "").trim();
    this.department = String(details.department || "").trim();
    this.visitType = String(details.visitType || "").trim();
    this.preferredDate = String(details.preferredDate || details.date || "").trim();
    this.status = String(details.status || "Pending");
    this.categoryCode = "GEN";
    this.preparationTitle = "General Hospital Visit Preparation";
    this.preparationInstructions = [
      "Bring a valid government-issued or school ID.",
      "Arrive at least 15 minutes before your scheduled date window.",
      "Proceed to the Central Information and Registration Desk upon arrival."
    ];
    this.estimatedDuration = "30–45 minutes";
    this.locationWing = "Main Outpatient Building, Ground Floor";
    this.priorityNote = "Bring any previous medical notes or current prescriptions.";
    this.referenceNumber = details.referenceNumber || "";
  }

  /**
   * Ensures a unique reference number is assigned using this product's categoryCode.
   */
  ensureReferenceNumber() {
    if (!this.referenceNumber) {
      this.referenceNumber = generateReferenceNumber(this.categoryCode);
    }
    return this.referenceNumber;
  }

  /**
   * Serializes the product into a database-ready record for Supabase PostgreSQL.
   * @param {string|null} userId
   */
  toDatabaseRecord(userId = null) {
    this.ensureReferenceNumber();
    const record = {
      reference_number: this.referenceNumber,
      patient_name: this.patientName,
      patient_age: this.patientAge,
      patient_contact: this.patientContact,
      department: this.department,
      visit_type: this.visitType,
      category_code: this.categoryCode,
      preferred_date: this.preferredDate,
      status: this.status,
      preparation_title: this.preparationTitle,
      preparation_instructions: [...this.preparationInstructions],
      estimated_duration: this.estimatedDuration,
      location_wing: this.locationWing,
      priority_note: this.priorityNote
    };
    if (userId) {
      record.user_id = userId;
    }
    return record;
  }

  /**
   * Returns a normalized client-side summary object for UI rendering.
   */
  toSummaryObject() {
    this.ensureReferenceNumber();
    return {
      referenceNumber: this.referenceNumber,
      patientName: this.patientName,
      patientAge: this.patientAge,
      patientContact: this.patientContact,
      department: this.department,
      visitType: this.visitType,
      date: this.preferredDate,
      preferredDate: this.preferredDate,
      status: this.status,
      categoryCode: this.categoryCode,
      preparationTitle: this.preparationTitle,
      preparationInstructions: [...this.preparationInstructions],
      estimatedDuration: this.estimatedDuration,
      locationWing: this.locationWing,
      priorityNote: this.priorityNote
    };
  }
}

/**
 * Concrete Product 1: ConsultationAppointment
 * Covers Outpatient Department & General Medicine visits.
 */
class ConsultationAppointment extends HospitalAppointment {
  constructor(details = {}) {
    super(details);
    this.categoryCode = "OPD";
    this.preparationTitle = "Outpatient & General Consultation Checklist";
    this.estimatedDuration = "30–45 minutes";
    this.locationWing = "Outpatient Consultation Wing, Rooms 101–108";
    this.priorityNote = "List your current medications and recent symptoms before seeing the physician.";
    this.preparationInstructions = [
      "Bring a valid ID, previous consultation slips, and a written list of current medications.",
      "Check in at the Outpatient Triage Counter 20 minutes early for vital signs recording.",
      "If coming for a follow-up assessment, bring your most recent laboratory or imaging results."
    ];
    this.ensureReferenceNumber();
  }
}

/**
 * Concrete Product 2: LaboratoryAppointment
 * Covers Laboratory & Diagnostic Services visits.
 */
class LaboratoryAppointment extends HospitalAppointment {
  constructor(details = {}) {
    super(details);
    this.categoryCode = "LAB";
    this.preparationTitle = "Laboratory & Diagnostic Preparation Guidelines";
    this.estimatedDuration = "20–40 minutes";
    this.locationWing = "Clinical Laboratory Unit, Ground Floor East Wing";
    this.priorityNote = "Fasting blood chemistry tests require 8–10 hours of overnight fasting (plain water only).";
    this.preparationInstructions = [
      "Bring your clinician's signed laboratory request form and valid identification.",
      "For fasting blood sugar or lipid profile tests, fast for 8–10 hours prior to sample collection.",
      "Wear comfortable clothing with sleeves that can be rolled up easily for blood collection."
    ];
    this.ensureReferenceNumber();
  }
}

/**
 * Concrete Product 3: PediatricAppointment
 * Covers Pediatrics & Child Health consultations.
 */
class PediatricAppointment extends HospitalAppointment {
  constructor(details = {}) {
    super(details);
    this.categoryCode = "PED";
    this.preparationTitle = "Pediatric & Child Wellness Visit Checklist";
    this.estimatedDuration = "30–50 minutes";
    this.locationWing = "Pediatric Care Clinic, Ground Floor South Wing";
    this.priorityNote = "A parent or authorized legal guardian must accompany patients under 18 years old.";
    this.preparationInstructions = [
      "Bring the child's immunization booklet (Baby Book) and growth or medical history records.",
      "Ensure a parent or legal guardian accompanies the pediatric patient with a valid ID.",
      "Pack extra diapers, a small towel, or comfort items for infants and young children."
    ];
    this.ensureReferenceNumber();
  }
}

/**
 * Concrete Product 4: MaternalAppointment
 * Covers OB-GYN & Maternal Care consultations.
 */
class MaternalAppointment extends HospitalAppointment {
  constructor(details = {}) {
    super(details);
    this.categoryCode = "MAT";
    this.preparationTitle = "Maternal & OB-GYN Care Preparation Guide";
    this.estimatedDuration = "40–60 minutes";
    this.locationWing = "Maternal & Women's Wellness Center, 2nd Floor";
    this.priorityNote = "Keep your Mother and Child Book and recent ultrasound or prenatal lab results ready.";
    this.preparationInstructions = [
      "Bring your Maternal Health Record Book, PhilHealth details, and previous ultrasound reports.",
      "Note the first day of your last menstrual period (LMP) and any prenatal vitamins you take.",
      "Wear comfortable two-piece clothing for easier prenatal or physical examination."
    ];
    this.ensureReferenceNumber();
  }
}

/**
 * Concrete Product 5: SocialServiceAppointment
 * Covers Medical Social Services & PhilHealth / Malasakit assistance visits.
 */
class SocialServiceAppointment extends HospitalAppointment {
  constructor(details = {}) {
    super(details);
    this.categoryCode = "MSS";
    this.preparationTitle = "Medical Social Services & Assistance Requirements";
    this.estimatedDuration = "25–45 minutes";
    this.locationWing = "Medical Social Work Office, Administrative Wing";
    this.priorityNote = "Ensure photocopies of valid IDs and billing or prescription documents are complete.";
    this.preparationInstructions = [
      "Bring a valid government ID of both the patient and the authorized family representative.",
      "Prepare your updated PhilHealth Member Data Record (MDR) or Barangay Certificate of Indigency.",
      "Present the official medical abstract, prescription, or hospital statement of account."
    ];
    this.ensureReferenceNumber();
  }
}

/* =============================================================
   2. CREATOR HIERARCHY (FACTORY METHOD DESIGN PATTERN)
   ============================================================= */

/**
 * Base Creator Class: AppointmentCreator
 * Declares the Factory Method `createAppointment(details)` that subclasses override.
 */
class AppointmentCreator {
  constructor() {
    if (new.target === AppointmentCreator) {
      throw new Error("AppointmentCreator is an abstract base class and cannot be instantiated directly.");
    }
  }

  /**
   * Factory Method — must be overridden by concrete department creators.
   * @param {Object} _details
   * @returns {HospitalAppointment}
   */
  createAppointment(_details) {
    throw new Error("Subclasses must override createAppointment(details).");
  }

  /**
   * Template operation that relies on the Factory Method to construct,
   * enrich, and return a validated department-specific appointment product.
   * @param {Object} details
   * @returns {HospitalAppointment}
   */
  buildAppointment(details) {
    const appointment = this.createAppointment(details);
    appointment.ensureReferenceNumber();
    return appointment;
  }

  /**
   * Returns department-specific preparation instructions without persisting a record,
   * allowing the booking form to dynamically display preparation guidance.
   * @param {string} departmentName
   */
  getPreparationMetadata(departmentName = "") {
    const sampleProduct = this.createAppointment({
      department: departmentName,
      patientName: "Preview",
      patientAge: 30,
      patientContact: "09123456789",
      visitType: "Initial consultation",
      preferredDate: "2099-01-01"
    });
    return {
      categoryCode: sampleProduct.categoryCode,
      title: sampleProduct.preparationTitle,
      instructions: [...sampleProduct.preparationInstructions],
      estimatedDuration: sampleProduct.estimatedDuration,
      locationWing: sampleProduct.locationWing,
      priorityNote: sampleProduct.priorityNote
    };
  }
}

/**
 * Concrete Creator 1: ConsultationCreator
 */
class ConsultationCreator extends AppointmentCreator {
  createAppointment(details) {
    return new ConsultationAppointment(details);
  }
}

/**
 * Concrete Creator 2: LaboratoryCreator
 */
class LaboratoryCreator extends AppointmentCreator {
  createAppointment(details) {
    return new LaboratoryAppointment(details);
  }
}

/**
 * Concrete Creator 3: PediatricCreator
 */
class PediatricCreator extends AppointmentCreator {
  createAppointment(details) {
    return new PediatricAppointment(details);
  }
}

/**
 * Concrete Creator 4: MaternalCreator
 */
class MaternalCreator extends AppointmentCreator {
  createAppointment(details) {
    return new MaternalAppointment(details);
  }
}

/**
 * Concrete Creator 5: SocialServiceCreator
 */
class SocialServiceCreator extends AppointmentCreator {
  createAppointment(details) {
    return new SocialServiceAppointment(details);
  }
}

/**
 * Resolves the appropriate Concrete Creator for a selected hospital department.
 * @param {string} department
 * @returns {AppointmentCreator}
 */
function getAppointmentCreatorForDepartment(department) {
  const normalized = String(department || "").trim().toLowerCase();

  if (normalized.includes("lab") || normalized.includes("diagnostic")) {
    return new LaboratoryCreator();
  }
  if (normalized.includes("pediatric") || normalized.includes("child")) {
    return new PediatricCreator();
  }
  if (normalized.includes("ob-gyn") || normalized.includes("maternal") || normalized.includes("women")) {
    return new MaternalCreator();
  }
  if (normalized.includes("social") || normalized.includes("assistance") || normalized.includes("pharmacy")) {
    return new SocialServiceCreator();
  }
  // Default for Outpatient Department, General Medicine, and other clinical consultations
  return new ConsultationCreator();
}

// Export classes and resolver globally for browser script integration
window.HospitalAppointment = HospitalAppointment;
window.ConsultationAppointment = ConsultationAppointment;
window.LaboratoryAppointment = LaboratoryAppointment;
window.PediatricAppointment = PediatricAppointment;
window.MaternalAppointment = MaternalAppointment;
window.SocialServiceAppointment = SocialServiceAppointment;

window.AppointmentCreator = AppointmentCreator;
window.ConsultationCreator = ConsultationCreator;
window.LaboratoryCreator = LaboratoryCreator;
window.PediatricCreator = PediatricCreator;
window.MaternalCreator = MaternalCreator;
window.SocialServiceCreator = SocialServiceCreator;
window.getAppointmentCreatorForDepartment = getAppointmentCreatorForDepartment;
