# Lapu-Lapu City District Hospital — Website Concept

A responsive **hospital website concept** built with **HTML, CSS, and vanilla JavaScript**, enhanced with behind-the-scenes **Singleton** and **Factory Method** design patterns and **Supabase Authentication & PostgreSQL** integration (with Row Level Security).

## Project Structure

- `index.html` — Website sections, booking form with dynamic preparation instructions, and the **My appointments** patient portal.
- `style.css` — Responsive forest-green, warm cream, and muted gold design system.
- `config.js` — `SupabaseClientSingleton` database connection manager and public Supabase configuration.
- `factory.js` — **Factory Method Design Pattern** (`AppointmentCreator` base class and department creators: `ConsultationCreator`, `LaboratoryCreator`, `PediatricCreator`, `MaternalCreator`, `SocialServiceCreator`).
- `singleton.js` — **Singleton Design Pattern** (`AppointmentManager` class managing appointment creation, retrieval, rescheduling, cancellation, statistics, and patient session state).
- `script.js` — UI event handlers connecting the DOM with `AppointmentManager` and `AppointmentCreator`.
- `schema.sql` — PostgreSQL tables (`patient_profiles`, `appointments`), triggers, and Row Level Security (RLS) policies.
- `assets/*.jpg` — Four bundled illustrative healthcare images.
- `JAVASCRIPT_GUIDE.md` — Slide-by-slide JavaScript basics guide.

## Connecting to Supabase (Database Setup Instructions)

1. Create a project at [supabase.com](https://supabase.com).
2. In the Supabase Dashboard, open the **SQL Editor**, paste the entire contents of `schema.sql`, and click **Run**. This creates:
   - `public.patient_profiles` (with RLS enabled so patients can only access their own profile)
   - `public.appointments` (with RLS enabled so patients can only `SELECT`, `INSERT`, and `UPDATE` rows where `auth.uid() = user_id`)
3. Go to **Project Settings → API** and copy your **Project URL** and **`anon` public key** (never put your `service_role` secret key in frontend files).
4. Open `config.js` and replace the placeholder strings in `SUPABASE_CONFIG`:
   ```js
   const SUPABASE_CONFIG = Object.freeze({
     url: "https://your-project-id.supabase.co",
     anonKey: "your-public-anon-key",
     tableName: "appointments",
     profileTableName: "patient_profiles"
   });
   ```
5. If no live Supabase credentials are configured yet, `SupabaseClientSingleton` automatically uses an in-memory RLS-enforcing session gateway (without storing appointment data in `localStorage`) so you can test the entire workflow immediately offline.

## Quick Testing Checklist

- [ ] **Factory Method in Booking Form:** Under **Appointment demo**, select different departments (*Outpatient Department*, *Laboratory Services*, *Pediatrics*, *OB-GYN*, *Medical Social Services*) and verify that the **Visit preparation** checklist, location wing, and estimated visit duration update dynamically.
- [ ] **Patient Registration & Login:** Scroll to **My appointments**, create a patient account, and verify the dashboard loads your profile and statistics.
- [ ] **Appointment Creation (`addAppointment`):** While signed in, submit the appointment form and confirm a unique reference number (e.g., `LLCDH-2026-LAB-...`) is generated and added to **My appointments**.
- [ ] **Search & Filter (`getAppointments`):** Filter by status (*Pending*, *Rescheduled*, *Cancelled*), filter by department, or search by reference number.
- [ ] **Reschedule (`rescheduleAppointment`) & Cancel (`cancelAppointment`):** Click **Reschedule** on an appointment to pick a new future date, or click **Cancel visit** and confirm cancellation; verify the dashboard statistics (`getStatistics`) update immediately.
- [ ] **Patient Privacy & Isolation:** Sign out and register a second patient account; verify that the first patient's appointments cannot be viewed or modified.
