# Applying the JavaScript Basic PowerPoint to the Hospital Website

**Source:** Uploaded `1JavaScript Basic.pptx`, slides **1–17**. The last slide (slide 18) contains assignment/submission instructions and was **ignored** as requested.

This project applies the lessons to visible, practical website features, instead of displaying code without any effect.

## Slide 1 — JavaScript fundamentals

JavaScript makes static HTML interactive by responding to browser events and modifying page elements (the **DOM**).

**Where applied:** In `script.js`, `initializeWebsite()` uses `addEventListener("click", ...)` for service filters, navigation, FAQs, and gallery. It listens for form `submit` and department `change`. Functions create HTML elements using `document.createElement()` and change their text using `.textContent`.

**Demonstration:** Click **Support services** and watch the displayed cards change without reloading the page.

## Slides 2–5 — Variables, types of variables, and execution

Think of a variable as a labeled container storing a value, such as a patient's name or age.

Three declaration keywords appear in `script.js`:

```js
var selectedServiceCategory = "All";  // var: older, function-scoped declaration
let latestPreview = null;             // let: can be reassigned
const galleryItems = [ /* photos */ ]; // const: binding cannot be reassigned
```

Data types used in the appointment preview:

```js
const patientName = "Sample Patient"; // String
const patientAge = 24;                 // Number
const isConfirmed = false;            // Boolean
let latestPreview = null;             // Null (before there is a preview)
```

**Demonstration:** Submit sample details and see those variable values appear in the confirmation preview. `Number()` converts the age input into a number. The status is always a preview, never an actual confirmed booking.

## Slides 6–9 — Objects and executing object code

An **object** groups related information using property names. A patient appointment is like a patient information sheet: different fields belong to one record.

**Object literal example from `previewAppointment()`:**

```js
latestPreview = {
  patientName,
  patientAge,
  patientContact,
  department,
  visitType,
  date,
  isConfirmed,
  status: "Demo preview only"
};
```

**Other object examples:** `services` contains multiple object literals, the `visitTypesByDepartment` object stores arrays of visit types, and `new Date()` constructs a built-in JavaScript Date object. Properties are accessed with the `.` or `[]` notation.

**Demonstration:** Submit the form and explain how the confirmation summary reads properties such as `latestPreview.patientName`.

## Slides 10–13 — Arrays, types of arrays, and execution

An **array** is an ordered collection, similar to a list of hospital services.

```js
const galleryItems = [
  { file: "assets/consultation.jpg", name: "Illustrative patient consultation" },
  { file: "assets/reception.jpg", name: "Illustrative reception area" }
];
```

- `services` is an **array of objects** for hospital cards.
- Each department's visit types form an **array of strings**.
- `validations` is an **array of objects** holding form validation rules.
- `galleryItems` is an **array of objects** holding photo details.

Methods used: `.filter()` to select matching services, `.forEach()` to build interface elements, and `.includes()` to verify a selected visit type. Arrays are indexed from `0` in JavaScript.

**Demonstration:** Select **Clinical care**. The `services.filter(...)` function returns only the service objects with category `"Clinical"`.

## Slides 14–17 — Functions, types of functions, and execution

A **function** is a reusable set of instructions, similar to hospital workflows that can be carried out whenever needed.

Three styles from the project:

**Function declaration:**

```js
function populateDepartments() {
  // Build department options from Object.keys(...)
}
```

**Function expression:**

```js
const isFutureDate = function (dateString) {
  // Checks if a date is later than today; returns a Boolean
};
```

**Arrow function:**

```js
const toLocalISODate = (date) => {
  // Returns a YYYY-MM-DD string using the computer's local date
};
```

Other functions include `renderServices()`, `populateVisitTypes()`, `validateForm()`, `previewAppointment()`, `resetBooking()`, `createIcon()`, and `formatDate()`.

**Demonstration:** The browser calls `previewAppointment(event)` after clicking **Preview appointment request**. This function calls `validateForm()`, creates an appointment object, and updates the page using the DOM.

## Suggested short live-demo flow

1. Show the **Home** page and explain that HTML structures the page, CSS styles it, and JavaScript makes it interactive.
2. Under **Services**, click the category filters to demonstrate **arrays, objects, and functions**.
3. Under **Appointment demo**, change the department to show **arrays** controlling a dropdown.
4. Submit the blank form first to demonstrate **validation**, **Boolean** values, and **conditionals**.
5. Enter fictional details, submit, and explain the **variables** and **object** behind the preview.
6. Open a **Gallery** photo and expand an FAQ to show **DOM manipulation and event handling**.

**Remember:** This is a teaching demonstration only; the website does not actually process hospital appointments or store patient information.
