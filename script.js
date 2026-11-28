/* =============================================================
   HOSPITAL WEBSITE — JAVASCRIPT BASICS & DESIGN PATTERNS INTEGRATION
   Based on slides 1–17 of the uploaded “JavaScript Basic” PPTX,
   enhanced with behind-the-scenes Singleton (`AppointmentManager`)
   and Factory Method (`AppointmentCreator` subclasses) patterns.

   1. FUNDAMENTALS      DOM, events, conditions, loops
   2. VARIABLES & TYPES var / let / const; string, number, boolean
   3. OBJECTS           Object literals for services and appointment
   4. ARRAYS            Lists, forEach(), filter(), Object.keys()
   5. FUNCTIONS         Declarations, function expressions, arrows
   6. DESIGN PATTERNS   Singleton (singleton.js) & Factory Method (factory.js)
   ============================================================= */

/* OBJECTS inside an ARRAY: each service has named properties.
   This also demonstrates STRING data types and a simple DATA MODEL. */
const services = [
  { name: "Emergency care", category: "Clinical", icon: "i-heart", description: "Urgent care and initial medical assessment for patients who need immediate attention." },
  { name: "Outpatient services", category: "Clinical", icon: "i-stethoscope", description: "Medical consultations and follow-up care for everyday health concerns." },
  { name: "Maternal & child care", category: "Clinical", icon: "i-baby", description: "Supportive care for mothers, children, and growing families." },
  { name: "Laboratory services", category: "Clinical", icon: "i-flask", description: "Basic diagnostic procedures and laboratory support when requested by a clinician." },
  { name: "Pharmacy services", category: "Support", icon: "i-pill", description: "Guidance and access to medicines subject to availability and hospital policies." },
  { name: "Social services", category: "Support", icon: "i-hand", description: "Assistance and information to help patients explore available support programs." }
];

/* OBJECT: each key is a department. Its value is an ARRAY of example visit types.
   Mapped directly to the Factory Method creators in factory.js:
   - Outpatient Department / General Medicine -> ConsultationCreator
   - OB-GYN                                   -> MaternalCreator
   - Pediatrics                               -> PediatricCreator
   - Laboratory Services                      -> LaboratoryCreator
   - Medical Social Services                  -> SocialServiceCreator */
const visitTypesByDepartment = {
  "Outpatient Department": ["Initial consultation", "Follow-up consultation"],
  "OB-GYN": ["Maternal health consultation", "Gynecological consultation"],
  "Pediatrics": ["Child health consultation", "Pediatric follow-up"],
  "General Medicine": ["General medical consultation", "Follow-up assessment"],
  "Laboratory Services": ["Fasting blood chemistry", "Routine diagnostic workup"],
  "Medical Social Services": ["PhilHealth & medical assistance", "Social work assessment"]
};

/* VARIABLES: var (function-scoped), let (reassignable), const (not reassigned).
   Prefer const and let in modern JavaScript; var appears for teaching the topic. */
var selectedServiceCategory = "All"; // String
let latestPreview = null;            // null until a booking is previewed
let activeStatusFilter = "All";      // Current status filter in My Appointments
let activeDepartmentFilter = "All";  // Current department filter in My Appointments
let activeSearchQuery = "";          // Current search query in My Appointments

const galleryItems = [                // Array of object literals
  { file: "assets/consultation.jpg", name: "Illustrative patient consultation" },
  { file: "assets/reception.jpg", name: "Illustrative reception area" },
  { file: "assets/care-team.jpg", name: "Illustrative medical care team" },
  { file: "assets/laboratory.jpg", name: "Illustrative laboratory workspace" }
];

/* FUNCTION DECLARATION: can be used by other functions in this file. */
function createIcon(iconName, extraClass = "") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", extraClass ? "icon " + extraClass : "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#" + iconName);
  svg.appendChild(use);
  return svg;
}

/* TOPICS: Arrays (filter, forEach), Objects (.name), Functions, DOM manipulation.
   The list is derived from the current filter instead of hardcoded HTML. */
function renderServices(category) {
  const grid = document.getElementById("service-grid");
  grid.replaceChildren();

  // Array.filter() returns a NEW array, leaving services unchanged.
  const visibleServices = services.filter(function (service) {
    return category === "All" || service.category === category;
  });

  visibleServices.forEach(function (service) {
    const card = document.createElement("article");
    card.className = "service-card";

    const iconBox = document.createElement("span");
    iconBox.className = "service-icon";
    iconBox.appendChild(createIcon(service.icon));

    const heading = document.createElement("h3");
    heading.textContent = service.name;

    const description = document.createElement("p");
    description.textContent = service.description;

    const label = document.createElement("span");
    label.className = "service-type";
    label.textContent = service.category === "Clinical" ? "CLINICAL CARE" : "PATIENT SUPPORT";

    card.append(iconBox, heading, description, label);
    grid.appendChild(card);
  });
}

/* FUNCTION DECLARATION: populates the department dropdowns from OBJECT keys.
   Object.keys() gives us an ARRAY, then forEach loops over its strings. */
function populateDepartments() {
  const dropdown = document.getElementById("patient-department");
  const filterDropdown = document.getElementById("appointment-dept-filter");

  Object.keys(visitTypesByDepartment).forEach(function (department) {
    const option = document.createElement("option");
    option.value = department;
    option.textContent = department;
    dropdown.appendChild(option);

    if (filterDropdown) {
      const filterOption = document.createElement("option");
      filterOption.value = department;
      filterOption.textContent = department;
      filterDropdown.appendChild(filterOption);
    }
  });
}

/**
 * FACTORY METHOD PATTERN INTEGRATION IN BOOKING FORM:
 * Dynamically resolves the concrete `AppointmentCreator` subclass for the
 * selected department and displays tailored preparation instructions.
 * @param {string} chosenDepartment
 */
function renderDepartmentPreparation(chosenDepartment) {
  const prepBox = document.getElementById("department-prep-box");
  const titleEl = document.getElementById("prep-box-title");
  const listEl = document.getElementById("prep-box-list");
  const locationEl = document.getElementById("prep-box-location");
  const durationEl = document.getElementById("prep-box-duration");

  if (!prepBox || !titleEl || !listEl) return;

  if (!chosenDepartment || !Object.hasOwn(visitTypesByDepartment, chosenDepartment)) {
    prepBox.hidden = true;
    listEl.replaceChildren();
    return;
  }

  // Resolve Concrete Creator via Factory Method pattern (factory.js)
  const creator = window.getAppointmentCreatorForDepartment(chosenDepartment);
  const metadata = creator.getPreparationMetadata(chosenDepartment);

  titleEl.textContent = metadata.title;
  listEl.replaceChildren();
  metadata.instructions.forEach(function (instruction) {
    const li = document.createElement("li");
    li.textContent = instruction;
    listEl.appendChild(li);
  });

  if (locationEl) {
    locationEl.replaceChildren(createIcon("i-map", "tiny"), document.createTextNode(" " + metadata.locationWing));
  }
  if (durationEl) {
    durationEl.replaceChildren(
      createIcon("i-clock", "tiny"),
      document.createTextNode(" Estimated visit: " + metadata.estimatedDuration)
    );
  }

  prepBox.hidden = false;
}

/* PARAMETER: chosenDepartment is a string from the select box. */
function populateVisitTypes(chosenDepartment) {
  const dropdown = document.getElementById("patient-doctor");
  dropdown.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = chosenDepartment ? "Choose a visit type" : "Choose a department first";
  dropdown.appendChild(placeholder);

  // CONDITIONAL / BOOLEAN: disable it if no department is chosen.
  dropdown.disabled = !chosenDepartment;
  renderDepartmentPreparation(chosenDepartment);

  if (!chosenDepartment) return;

  const availableTypes = visitTypesByDepartment[chosenDepartment] || [];
  availableTypes.forEach(function (visitType) {
    const option = document.createElement("option");
    option.value = visitType;
    option.textContent = visitType;
    dropdown.appendChild(option);
  });
}

/* FUNCTION: returns a String from a Date OBJECT; does not change the data. */
function formatDate(dateString) {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(String(dateString))) {
    return String(dateString || "Not set");
  }
  const parts = dateString.split("-"); // Array of strings: [YYYY, MM, DD]
  const year = Number(parts[0]);      // Number data type
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const dateObject = new Date(year, month, day); // Built-in JavaScript object
  return dateObject.toLocaleDateString("en-PH", {
    year: "numeric", month: "long", day: "numeric"
  });
}

/* ARROW FUNCTION: modern, concise function style; returns YYYY-MM-DD in LOCAL time.
   Avoids potential timezone issues caused by toISOString(). */
const toLocalISODate = (date) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

/* FUNCTION EXPRESSION (another slide topic): returns a Boolean. */
const isFutureDate = function (dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
  const chosen = new Date(dateString + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return !Number.isNaN(chosen.getTime()) && chosen > today;
};

/* Shows an accessible inline validation message. */
function setFieldError(fieldId, errorId, hasError) {
  const field = document.getElementById(fieldId);
  const message = document.getElementById(errorId);
  field.classList.toggle("input-error", hasError);
  field.setAttribute("aria-invalid", String(hasError));
  message.classList.toggle("show", hasError);
}

/* TOPICS: Boolean variables, String values, Number(), logical operators, if. */
function validateForm() {
  const name = document.getElementById("patient-name").value.trim();
  const age = Number(document.getElementById("patient-age").value);
  const department = document.getElementById("patient-department").value;
  const visitType = document.getElementById("patient-doctor").value;
  const date = document.getElementById("patient-date").value;
  const mobile = document.getElementById("patient-contact").value.trim();

  const validations = [
    { field: "patient-name", error: "err-name", invalid: name.length < 2 },
    { field: "patient-age", error: "err-age", invalid: !Number.isInteger(age) || age < 1 || age > 120 },
    { field: "patient-contact", error: "err-contact", invalid: !/^09\d{9}$/.test(mobile) },
    { field: "patient-department", error: "err-dept", invalid: !Object.hasOwn(visitTypesByDepartment, department) },
    { field: "patient-doctor", error: "err-doctor", invalid: !(visitTypesByDepartment[department] || []).includes(visitType) },
    { field: "patient-date", error: "err-date", invalid: !isFutureDate(date) }
  ];

  let isValid = true; // Boolean changes when any error is found.
  let firstInvalidField = null;
  validations.forEach(function (check) {
    setFieldError(check.field, check.error, check.invalid);
    if (check.invalid) {
      isValid = false;
      if (firstInvalidField === null) firstInvalidField = document.getElementById(check.field);
    }
  });
  if (firstInvalidField) firstInvalidField.focus();
  return isValid;
}

/**
 * Displays a dismissible status banner inside the My Appointments section.
 */
function showPortalFeedback(message, isError = false) {
  const banner = document.getElementById("portal-feedback");
  if (!banner) return;

  if (!message) {
    banner.hidden = true;
    banner.replaceChildren();
    return;
  }

  banner.classList.toggle("is-error", Boolean(isError));
  banner.replaceChildren();

  const textSpan = document.createElement("span");
  textSpan.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "portal-feedback-close";
  closeBtn.textContent = "Dismiss";
  closeBtn.addEventListener("click", function () {
    banner.hidden = true;
  });

  banner.append(textSpan, closeBtn);
  banner.hidden = false;
}

/* TOPICS WORKING TOGETHER: Event -> Functions -> Singleton + Factory -> Object -> DOM. */
async function previewAppointment(event) {
  event.preventDefault();
  if (!validateForm()) return;

  const submitBtn = document.getElementById("appointment-submit-btn");
  const originalBtnDisabled = submitBtn ? submitBtn.disabled : false;
  if (submitBtn) submitBtn.disabled = true;

  try {
    // VARIABLES & DATA TYPES: String, Number, Boolean
    const patientName = document.getElementById("patient-name").value.trim();
    const patientAge = Number(document.getElementById("patient-age").value);
    const patientContact = document.getElementById("patient-contact").value.trim();
    const department = document.getElementById("patient-department").value;
    const visitType = document.getElementById("patient-doctor").value;
    const date = document.getElementById("patient-date").value;

    // Delegate creation to AppointmentManager Singleton (which invokes Factory Method)
    const manager = window.AppointmentManager.getInstance();
    const { appointment, persistedToDatabase } = await manager.addAppointment({
      patientName,
      patientAge,
      patientContact,
      department,
      visitType,
      preferredDate: date
    });

    latestPreview = {
      ...appointment,
      date: appointment.preferredDate || date,
      isConfirmed: persistedToDatabase
    };

    // ARRAY OF OBJECTS: map labels to Object property values.
    const summaryItems = [
      { label: "Reference number", value: latestPreview.referenceNumber },
      { label: "Patient", value: latestPreview.patientName },
      { label: "Age", value: latestPreview.patientAge + " years" },
      { label: "Mobile", value: latestPreview.patientContact },
      { label: "Department", value: latestPreview.department },
      { label: "Visit type", value: latestPreview.visitType },
      { label: "Preferred date", value: formatDate(latestPreview.date) },
      { label: "Location wing", value: latestPreview.locationWing || "Main Outpatient Wing" },
      {
        label: "Status",
        value: persistedToDatabase ? "Pending — Saved to your account" : "Demo preview only (Sign in to save)"
      }
    ];

    const summary = document.getElementById("confirmation-content");
    summary.replaceChildren();
    summaryItems.forEach(function (item) {
      const detail = document.createElement("div");
      detail.className = "confirmation-detail";
      const label = document.createElement("small");
      label.textContent = item.label;
      const value = document.createElement("strong");
      value.textContent = String(item.value); // Safe: no innerHTML from user input.
      detail.append(label, value);
      summary.appendChild(detail);
    });

    // Populate Factory-generated preparation reminders in confirmation card
    const confirmPrep = document.getElementById("confirmation-prep");
    const confirmPrepTitle = document.getElementById("confirmation-prep-title");
    const confirmPrepList = document.getElementById("confirmation-prep-list");
    if (confirmPrep && confirmPrepTitle && confirmPrepList) {
      confirmPrepTitle.textContent = latestPreview.preparationTitle || "Visit Preparation Reminders";
      confirmPrepList.replaceChildren();
      (latestPreview.preparationInstructions || []).forEach(function (step) {
        const li = document.createElement("li");
        li.textContent = step;
        confirmPrepList.appendChild(li);
      });
      confirmPrep.hidden = (latestPreview.preparationInstructions || []).length === 0;
    }

    const headingEl = document.getElementById("confirmation-heading");
    const subheadingEl = document.getElementById("confirmation-subheading");
    const footerNoteEl = document.getElementById("confirmation-footer-note");

    if (headingEl) {
      headingEl.textContent = persistedToDatabase ? "Appointment request recorded" : "Preview created";
    }
    if (subheadingEl) {
      subheadingEl.textContent = persistedToDatabase
        ? `Reference ${latestPreview.referenceNumber} has been added to your personal appointment list.`
        : "This is a sample summary. Sign in under My appointments to save visits to your account.";
    }
    if (footerNoteEl) {
      footerNoteEl.textContent = persistedToDatabase
        ? "You can reschedule or cancel this request anytime in My appointments."
        : "No information was saved to an account in guest preview mode.";
    }

    document.getElementById("appointment-form").hidden = true;
    document.getElementById("confirmation-card").hidden = false;
    document.getElementById("booking-card").scrollIntoView({ behavior: "smooth", block: "center" });

    if (persistedToDatabase) {
      await refreshPatientDashboard({ showLoading: false });
      showPortalFeedback(`Appointment ${latestPreview.referenceNumber} was scheduled for ${formatDate(latestPreview.date)}.`);
    }
  } catch (err) {
    showPortalFeedback(err.message || "Unable to process appointment request.", true);
  } finally {
    if (submitBtn) submitBtn.disabled = originalBtnDisabled;
  }
}

function resetBooking() {
  const form = document.getElementById("appointment-form");
  form.reset();
  document.querySelectorAll(".form-error").forEach((message) => message.classList.remove("show"));
  document.querySelectorAll(".form-input").forEach((field) => {
    field.classList.remove("input-error");
    field.removeAttribute("aria-invalid");
  });
  populateVisitTypes("");
  latestPreview = null;
  document.getElementById("confirmation-card").hidden = true;
  form.hidden = false;
  prefillBookingFormForPatient();
  document.getElementById("patient-name").focus();
}

/**
 * Pre-fills patient name and mobile number in the booking form when signed in,
 * and updates the submit button caption appropriately.
 */
async function prefillBookingFormForPatient() {
  const manager = window.AppointmentManager.getInstance();
  const patient = await manager.getCurrentPatient();
  const nameInput = document.getElementById("patient-name");
  const contactInput = document.getElementById("patient-contact");
  const privacyText = document.getElementById("booking-privacy-text");
  const submitBtn = document.getElementById("appointment-submit-btn");

  if (patient) {
    if (nameInput && !nameInput.value.trim() && patient.fullName) {
      nameInput.value = patient.fullName;
    }
    if (contactInput && !contactInput.value.trim() && patient.contactNumber) {
      contactInput.value = patient.contactNumber;
    }
    if (privacyText) {
      privacyText.textContent = `Signed in as ${patient.fullName} (${patient.email}). Submitting this form saves the appointment directly to your account.`;
    }
    if (submitBtn) {
      submitBtn.replaceChildren(
        document.createTextNode("Schedule appointment "),
        createIcon("i-arrow", "small")
      );
    }
  } else {
    if (privacyText) {
      privacyText.textContent =
        "Sign in under My appointments to save bookings to your personal record, or submit below to preview.";
    }
    if (submitBtn) {
      submitBtn.replaceChildren(
        document.createTextNode("Preview appointment request "),
        createIcon("i-arrow", "small")
      );
    }
  }
}

/* =============================================================
   MY APPOINTMENTS PORTAL (AUTHENTICATION, DASHBOARD & ACTIONS)
   Powered by the AppointmentManager Singleton (singleton.js)
   ============================================================= */

/**
 * Renders the 4 dashboard statistics cards using `AppointmentManager.getInstance().getStatistics()`.
 */
function renderAppointmentStatistics() {
  const manager = window.AppointmentManager.getInstance();
  const stats = manager.getStatistics();

  const totalEl = document.getElementById("stat-total-count");
  const pendingEl = document.getElementById("stat-pending-count");
  const rescheduledEl = document.getElementById("stat-rescheduled-count");
  const nextDateEl = document.getElementById("stat-next-date");
  const nextDeptEl = document.getElementById("stat-next-dept");

  if (totalEl) totalEl.textContent = String(stats.total);
  if (pendingEl) pendingEl.textContent = String(stats.pending);
  if (rescheduledEl) rescheduledEl.textContent = String(stats.rescheduled);
  if (nextDateEl) {
    nextDateEl.textContent = stats.nextUpcomingDate ? formatDate(stats.nextUpcomingDate) : "None scheduled";
  }
  if (nextDeptEl) {
    nextDeptEl.textContent = stats.nextUpcomingDepartment || "Book a visit anytime";
  }
}

/**
 * Builds a single appointment card element with status indicator, reference badge,
 * preparation instructions, and inline Reschedule / Cancel controls.
 */
function createAppointmentRecordCard(record, minTomorrowDate) {
  const card = document.createElement("article");
  card.className = "appointment-record-card";
  card.dataset.appointmentId = record.id;

  // Header row: reference number, department, visit type, and status badge
  const topRow = document.createElement("div");
  topRow.className = "record-card-top";

  const titleWrap = document.createElement("div");
  const refBadge = document.createElement("span");
  refBadge.className = "record-ref-badge";
  refBadge.textContent = record.referenceNumber;

  const deptHeading = document.createElement("h4");
  deptHeading.textContent = record.department;

  const visitSub = document.createElement("p");
  visitSub.textContent = record.visitType;

  titleWrap.append(refBadge, deptHeading, visitSub);

  const statusBadge = document.createElement("span");
  const statusSlug = String(record.status || "Pending").toLowerCase();
  statusBadge.className = `status-badge status-${statusSlug}`;
  statusBadge.textContent = record.status;

  topRow.append(titleWrap, statusBadge);

  // Meta grid: preferred date, patient details, location wing, estimated duration
  const metaGrid = document.createElement("div");
  metaGrid.className = "record-meta-grid";

  const metaFields = [
    { label: "Preferred Date", value: formatDate(record.preferredDate) },
    { label: "Patient", value: `${record.patientName} (${record.patientAge} yrs)` },
    { label: "Hospital Wing", value: record.locationWing || "Main Outpatient Wing" },
    { label: "Contact Number", value: record.patientContact }
  ];

  metaFields.forEach(function (field) {
    const cell = document.createElement("div");
    cell.className = "record-meta-item";
    const small = document.createElement("small");
    small.textContent = field.label;
    const strong = document.createElement("strong");
    strong.textContent = field.value;
    cell.append(small, strong);
    metaGrid.appendChild(cell);
  });

  // Expandable department-specific preparation checklist (from Factory Method product)
  const prepDetails = document.createElement("details");
  prepDetails.className = "record-prep-details";
  const summary = document.createElement("summary");
  summary.append(
    document.createTextNode(record.preparationTitle || "Visit preparation instructions"),
    createIcon("i-chevron", "tiny")
  );
  const prepList = document.createElement("ul");
  (record.preparationInstructions || []).forEach(function (step) {
    const li = document.createElement("li");
    li.textContent = step;
    prepList.appendChild(li);
  });
  prepDetails.append(summary, prepList);

  card.append(topRow, metaGrid, prepDetails);

  // Interactive Reschedule and Cancel panels (only for non-cancelled appointments)
  if (record.status !== "Cancelled") {
    const inlineContainer = document.createElement("div");

    // Reschedule inline form
    const reschedulePanel = document.createElement("div");
    reschedulePanel.className = "record-inline-panel";
    reschedulePanel.hidden = true;

    const dateInputId = `reschedule-date-${record.id}`;
    const reschedLabel = document.createElement("label");
    reschedLabel.setAttribute("for", dateInputId);
    reschedLabel.textContent = "Select a new preferred future date:";

    const reschedRow = document.createElement("div");
    reschedRow.className = "record-inline-row";

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.id = dateInputId;
    dateInput.className = "form-input";
    dateInput.min = minTomorrowDate;
    dateInput.value = record.preferredDate >= minTomorrowDate ? record.preferredDate : minTomorrowDate;

    const saveDateBtn = document.createElement("button");
    saveDateBtn.type = "button";
    saveDateBtn.className = "button button-primary btn-small";
    saveDateBtn.textContent = "Confirm new date";

    const closeReschedBtn = document.createElement("button");
    closeReschedBtn.type = "button";
    closeReschedBtn.className = "button button-secondary btn-small";
    closeReschedBtn.textContent = "Keep current";

    reschedRow.append(dateInput, saveDateBtn, closeReschedBtn);
    reschedulePanel.append(reschedLabel, reschedRow);

    // Cancel confirmation inline panel
    const cancelPanel = document.createElement("div");
    cancelPanel.className = "record-inline-panel";
    cancelPanel.hidden = true;

    const cancelPrompt = document.createElement("p");
    cancelPrompt.textContent = `Are you sure you want to cancel appointment ${record.referenceNumber} on ${formatDate(record.preferredDate)}?`;

    const cancelRow = document.createElement("div");
    cancelRow.className = "record-inline-row";

    const confirmCancelBtn = document.createElement("button");
    confirmCancelBtn.type = "button";
    confirmCancelBtn.className = "button btn-danger-outline btn-small";
    confirmCancelBtn.textContent = "Yes, cancel appointment";

    const abortCancelBtn = document.createElement("button");
    abortCancelBtn.type = "button";
    abortCancelBtn.className = "button button-secondary btn-small";
    abortCancelBtn.textContent = "No, keep visit";

    cancelRow.append(confirmCancelBtn, abortCancelBtn);
    cancelPanel.append(cancelPrompt, cancelRow);

    // Action buttons bar
    const actionsBar = document.createElement("div");
    actionsBar.className = "record-actions-bar";

    const openReschedBtn = document.createElement("button");
    openReschedBtn.type = "button";
    openReschedBtn.className = "button button-secondary btn-small";
    openReschedBtn.textContent = "Reschedule";

    const openCancelBtn = document.createElement("button");
    openCancelBtn.type = "button";
    openCancelBtn.className = "button btn-danger-outline btn-small";
    openCancelBtn.textContent = "Cancel visit";

    openReschedBtn.addEventListener("click", function () {
      cancelPanel.hidden = true;
      reschedulePanel.hidden = !reschedulePanel.hidden;
      if (!reschedulePanel.hidden) dateInput.focus();
    });

    closeReschedBtn.addEventListener("click", function () {
      reschedulePanel.hidden = true;
    });

    openCancelBtn.addEventListener("click", function () {
      reschedulePanel.hidden = true;
      cancelPanel.hidden = !cancelPanel.hidden;
    });

    abortCancelBtn.addEventListener("click", function () {
      cancelPanel.hidden = true;
    });

    saveDateBtn.addEventListener("click", async function () {
      const newDate = dateInput.value;
      saveDateBtn.disabled = true;
      try {
        const manager = window.AppointmentManager.getInstance();
        const updated = await manager.rescheduleAppointment(record.id, newDate);
        showPortalFeedback(
          `Appointment ${updated.referenceNumber} has been rescheduled to ${formatDate(updated.preferredDate)}.`
        );
        await refreshPatientDashboard({ showLoading: false, forceRefresh: false });
      } catch (err) {
        showPortalFeedback(err.message || "Could not reschedule appointment.", true);
      } finally {
        saveDateBtn.disabled = false;
      }
    });

    confirmCancelBtn.addEventListener("click", async function () {
      confirmCancelBtn.disabled = true;
      try {
        const manager = window.AppointmentManager.getInstance();
        const cancelled = await manager.cancelAppointment(record.id);
        showPortalFeedback(`Appointment ${cancelled.referenceNumber} has been cancelled.`);
        await refreshPatientDashboard({ showLoading: false, forceRefresh: false });
      } catch (err) {
        showPortalFeedback(err.message || "Could not cancel appointment.", true);
      } finally {
        confirmCancelBtn.disabled = false;
      }
    });

    actionsBar.append(openReschedBtn, openCancelBtn);
    inlineContainer.append(reschedulePanel, cancelPanel);
    card.append(inlineContainer, actionsBar);
  }

  return card;
}

/**
 * Refreshes the My Appointments view based on current patient authentication state
 * and active search/filter selections.
 */
async function refreshPatientDashboard(options = {}) {
  const { showLoading = true, forceRefresh = true } = options;
  const manager = window.AppointmentManager.getInstance();
  const authPanel = document.getElementById("patient-auth-panel");
  const dashboardPanel = document.getElementById("patient-dashboard-panel");
  const loadingState = document.getElementById("appointments-loading-state");
  const emptyState = document.getElementById("appointments-empty-state");
  const listEl = document.getElementById("appointments-list");

  if (!authPanel || !dashboardPanel || !listEl) return;

  const patient = await manager.getCurrentPatient();
  await prefillBookingFormForPatient();

  if (!patient) {
    authPanel.hidden = false;
    dashboardPanel.hidden = true;
    listEl.replaceChildren();
    return;
  }

  authPanel.hidden = true;
  dashboardPanel.hidden = false;

  const nameHeading = document.getElementById("dashboard-patient-name");
  const metaSub = document.getElementById("dashboard-patient-meta");
  if (nameHeading) nameHeading.textContent = patient.fullName;
  if (metaSub) {
    metaSub.textContent = patient.contactNumber
      ? `${patient.email} • Mobile: ${patient.contactNumber}`
      : patient.email;
  }

  if (showLoading && loadingState) {
    loadingState.hidden = false;
    if (emptyState) emptyState.hidden = true;
    listEl.replaceChildren();
  }

  try {
    const filteredRecords = await manager.getAppointments({
      status: activeStatusFilter,
      department: activeDepartmentFilter,
      search: activeSearchQuery,
      forceRefresh
    });

    renderAppointmentStatistics();

    if (loadingState) loadingState.hidden = true;
    listEl.replaceChildren();

    if (filteredRecords.length === 0) {
      if (emptyState) {
        const emptyTitle = document.getElementById("empty-state-title");
        const emptyMsg = document.getElementById("empty-state-message");
        const hasFilters =
          activeStatusFilter !== "All" ||
          activeDepartmentFilter !== "All" ||
          activeSearchQuery.trim() !== "";

        if (emptyTitle) {
          emptyTitle.textContent = hasFilters
            ? "No matching appointments found"
            : "No scheduled visits yet";
        }
        if (emptyMsg) {
          emptyMsg.textContent = hasFilters
            ? "Try clearing your search query or switching the status and department filters above."
            : "You haven't booked any appointments under this account yet. Use the appointment form above to schedule your first visit.";
        }
        emptyState.hidden = false;
      }
      return;
    }

    if (emptyState) emptyState.hidden = true;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const minTomorrowDate = toLocalISODate(tomorrow);

    filteredRecords.forEach(function (record) {
      listEl.appendChild(createAppointmentRecordCard(record, minTomorrowDate));
    });
  } catch (err) {
    if (loadingState) loadingState.hidden = true;
    showPortalFeedback(err.message || "Error loading appointments.", true);
  }
}

/**
 * Wires up the Sign In, Registration, Logout, Search, and Filter controls
 * inside the My Appointments section.
 */
function initializeMyAppointmentsPortal() {
  const tabLoginBtn = document.getElementById("tab-login-btn");
  const tabRegisterBtn = document.getElementById("tab-register-btn");
  const loginPanel = document.getElementById("login-form-panel");
  const registerPanel = document.getElementById("register-form-panel");
  const loginForm = document.getElementById("patient-login-form");
  const registerForm = document.getElementById("patient-register-form");
  const logoutBtn = document.getElementById("patient-logout-btn");

  const switchAuthTab = function (showRegister) {
    if (!tabLoginBtn || !tabRegisterBtn || !loginPanel || !registerPanel) return;
    tabLoginBtn.classList.toggle("active", !showRegister);
    tabLoginBtn.setAttribute("aria-selected", String(!showRegister));
    tabRegisterBtn.classList.toggle("active", showRegister);
    tabRegisterBtn.setAttribute("aria-selected", String(showRegister));
    loginPanel.hidden = showRegister;
    registerPanel.hidden = !showRegister;
    showPortalFeedback("");
  };

  if (tabLoginBtn && tabRegisterBtn) {
    tabLoginBtn.addEventListener("click", () => switchAuthTab(false));
    tabRegisterBtn.addEventListener("click", () => switchAuthTab(true));
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;
      const errorEl = document.getElementById("login-error");
      const submitBtn = document.getElementById("login-submit-btn");

      if (errorEl) {
        errorEl.textContent = "";
        errorEl.classList.remove("show");
      }
      if (submitBtn) submitBtn.disabled = true;

      try {
        const manager = window.AppointmentManager.getInstance();
        const patient = await manager.signInPatient({ email, password });
        loginForm.reset();
        showPortalFeedback(`Welcome back, ${patient.fullName}. Your personal appointment records are ready.`);
        await refreshPatientDashboard({ showLoading: true, forceRefresh: true });
      } catch (err) {
        if (errorEl) {
          errorEl.textContent = err.message || "Unable to sign in.";
          errorEl.classList.add("show");
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const fullName = document.getElementById("register-name").value.trim();
      const email = document.getElementById("register-email").value.trim();
      const contactNumber = document.getElementById("register-contact").value.trim();
      const password = document.getElementById("register-password").value;
      const errorEl = document.getElementById("register-error");
      const submitBtn = document.getElementById("register-submit-btn");

      if (errorEl) {
        errorEl.textContent = "";
        errorEl.classList.remove("show");
      }
      if (submitBtn) submitBtn.disabled = true;

      try {
        const manager = window.AppointmentManager.getInstance();
        const result = await manager.registerPatient({
          fullName,
          email,
          contactNumber,
          password
        });
        registerForm.reset();

        if (result.session) {
          showPortalFeedback(
            `Account created for ${fullName}. You can now schedule and manage your personal appointments.`
          );
          await refreshPatientDashboard({ showLoading: true, forceRefresh: true });
        } else {
          switchAuthTab(false);
          showPortalFeedback(
            "Registration submitted! Please check your email inbox to confirm your account before signing in."
          );
        }
      } catch (err) {
        if (errorEl) {
          errorEl.textContent = err.message || "Unable to create patient account.";
          errorEl.classList.add("show");
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async function () {
      logoutBtn.disabled = true;
      try {
        const manager = window.AppointmentManager.getInstance();
        await manager.signOutPatient();
        activeStatusFilter = "All";
        activeDepartmentFilter = "All";
        activeSearchQuery = "";
        showPortalFeedback("You have signed out of your patient account.");
        await refreshPatientDashboard({ showLoading: false, forceRefresh: false });
      } catch (err) {
        showPortalFeedback(err.message || "Error signing out.", true);
      } finally {
        logoutBtn.disabled = false;
      }
    });
  }

  // Status filter chips
  document.querySelectorAll("[data-status-filter]").forEach(function (button) {
    button.addEventListener("click", function () {
      activeStatusFilter = button.dataset.statusFilter || "All";
      document.querySelectorAll("[data-status-filter]").forEach(function (chip) {
        const isSelected = chip === button;
        chip.classList.toggle("selected", isSelected);
        chip.setAttribute("aria-pressed", String(isSelected));
      });
      refreshPatientDashboard({ showLoading: false, forceRefresh: false });
    });
  });

  // Search input and department dropdown filter
  const searchInput = document.getElementById("appointment-search-input");
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      activeSearchQuery = this.value;
      refreshPatientDashboard({ showLoading: false, forceRefresh: false });
    });
  }

  const deptFilter = document.getElementById("appointment-dept-filter");
  if (deptFilter) {
    deptFilter.addEventListener("change", function () {
      activeDepartmentFilter = this.value;
      refreshPatientDashboard({ showLoading: false, forceRefresh: false });
    });
  }

  // Initial load of the patient portal
  refreshPatientDashboard({ showLoading: true, forceRefresh: true });
}

/* MAIN STARTUP FUNCTION: called automatically when the HTML is ready. */
function initializeWebsite() {
  // Services: respond to clicking different filter buttons.
  renderServices(selectedServiceCategory);
  document.querySelectorAll("#service-filters .filter-chip").forEach(function (button) {
    button.addEventListener("click", function () {
      selectedServiceCategory = button.dataset.filter;
      document.querySelectorAll("#service-filters .filter-chip").forEach((chip) => {
        const selected = chip === button;
        chip.classList.toggle("selected", selected);
        chip.setAttribute("aria-pressed", String(selected));
      });
      renderServices(selectedServiceCategory);
    });
  });

  // Appointment dropdowns: generated with arrays and objects + Factory Method prep guidelines.
  populateDepartments();
  document.getElementById("patient-department").addEventListener("change", function () {
    populateVisitTypes(this.value);
  });
  const dateField = document.getElementById("patient-date");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  dateField.min = toLocalISODate(tomorrow);
  document.getElementById("appointment-form").addEventListener("submit", previewAppointment);
  document.getElementById("new-booking-btn").addEventListener("click", resetBooking);

  // Initialize My Appointments portal (Singleton AppointmentManager integration)
  initializeMyAppointmentsPortal();

  // Mobile navigation: DOM event listener and Boolean state.
  const menuButton = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  menuButton.addEventListener("click", function () {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    menuButton.replaceChildren(createIcon(isOpen ? "i-menu" : "i-close"));
    mobileMenu.hidden = isOpen;
  });
  mobileMenu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      mobileMenu.hidden = true;
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation");
      menuButton.replaceChildren(createIcon("i-menu"));
    });
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 1060) {
      mobileMenu.hidden = true;
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.replaceChildren(createIcon("i-menu"));
    }
  });

  // FAQ: toggle the question's Boolean expanded state.
  document.querySelectorAll(".faq-question").forEach(function (button) {
    button.addEventListener("click", function () {
      const isExpanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!isExpanded));
      button.nextElementSibling.hidden = isExpanded;
    });
  });

  // Gallery: Array lookup + event listener + simple modal controls.
  const modal = document.getElementById("gallery-modal");
  const modalImage = document.getElementById("modal-image");
  const modalCaption = document.getElementById("modal-caption");
  let priorFocus = null;
  const closeGallery = function () {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    modalImage.src = "assets/consultation.jpg";
    if (priorFocus) priorFocus.focus();
  };
  document.querySelectorAll("[data-gallery]").forEach(function (button) {
    button.addEventListener("click", function () {
      const item = galleryItems[Number(button.dataset.gallery)];
      if (!item) return;
      priorFocus = document.activeElement;
      modalImage.src = item.file;
      modalImage.alt = item.name;
      modalCaption.textContent = item.name + " — AI-generated concept image";
      modal.hidden = false;
      document.body.classList.add("modal-open");
      document.getElementById("gallery-close").focus();
    });
  });
  document.getElementById("gallery-close").addEventListener("click", closeGallery);
  modal.addEventListener("click", function (event) {
    if (event.target === modal) closeGallery();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !modal.hidden) closeGallery();
  });

  // Fundamentals: scroll event, array iteration, string comparison.
  const navLinks = document.querySelectorAll(".desktop-nav .nav-link");
  const sections = document.querySelectorAll("main section[id]");
  const highlightCurrentLink = function () {
    let current = "home";
    sections.forEach(function (section) {
      if (window.scrollY + 160 >= section.offsetTop) current = section.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === "#" + current);
    });
  };
  window.addEventListener("scroll", highlightCurrentLink, { passive: true });
  highlightCurrentLink();
}

window.addEventListener("DOMContentLoaded", initializeWebsite);
