# Siwar Stays Dashboard

You are a Senior Full-Stack Architect and UI/UX Engineer. Build the complete Web Dashboard application for **Siwar Stays** — a luxury serviced-apartment and property management platform (led by Karim / Aref).

Build this Phase 1 web application cleanly with realistic Mock Data and an architecture designed for easy future API/webhook integrations (Airbnb, Booking.com, Agoda, WhatsApp, Maps/GPS, Push Notifications).

=========================================
1. BRAND IDENTITY & DESIGN SYSTEM (QUIET LUXURY)
=========================================
Strictly apply this visual identity across every page, sidebar, card, modal, and button:
- Primary (Forest Green): #0F382E (sidebar background, primary buttons, active indicators, key headers)
- Accent (Warm Gold): #D99F53 (highlights, active sidebar border/accent, smart AI badges, callouts)
- Base Background (Warm Cream): #F7F4EB (main page canvas)
- Secondary Surface / Borders (Soft Sand): #E8DCCB (card borders, subtle dividers, secondary pills)
- Primary Text (Charcoal): #1E2322
- Status Colors:
  - Cleared / Confirmed / Synced / Resolved: Soft green badge with dark green text (#2E7D32)
  - Not Cleared / Pending / Warning: Amber/gold or soft terracotta badge
  - Urgent / High Priority / Risk: Muted coral/red badge
- Typography:
  - Display / Brand Headings: Playfair Display or Cormorant Garamond (serif)
  - UI / Body / Data Tables: Inter or Plus Jakarta Sans (clean sans-serif)
- Layout & Localization:
  - Full RTL (Arabic) and LTR (English) support with a language switcher in the header/settings.
  - Default currency: EGP (with structure supporting multi-currency display).
  - Clean, airy, high-contrast cards with subtle shadows and generous spacing.

=========================================
2. USER HIERARCHY & ACCESS CONTROL (RBAC)
=========================================
Design the data model and UI permissions around 3 roles:
1. **Super Admin / HQ (Web Dashboard):** Full visibility across all areas, properties, units, reservations, staff, and individual task assignment. Creates/assigns units to Area Managers.
2. **Area Manager (Web + future Mobile Ops App):** Sees ONLY the properties/units assigned to their `area_manager_id`. Manages and assigns tasks to the Housekeeping/Field staff under them.
3. **Housekeeping / Field Staff (Future Mobile Ops App only):** Receives individual tasks, updates status, uploads photo proof, shares live shift location.

Enforce `area_manager_id` data isolation at the data/service layer (not just hidden in the UI).

=========================================
3. WEB SIDEBAR NAVIGATION & EXACT MODULES
=========================================
Build the Forest Green (#0F382E) sidebar with ONLY the following modules (no extra clutter):

1. **Dashboard / Overview**
   - Displays a dedicated **Date Picker** so the user can select ANY date (today, past, or future) and inspect that specific day's overview.
   - Summary KPI cards for the selected date: Total Check-ins, Total Check-outs, In-House count, Units Pending Clearance.
   - Clean side-by-side or tabbed lists of Check-ins and Check-outs for the selected date.

2. **Channels & Calendar (Live Calendar)**
   - Unified multi-channel calendar grid showing units vs. dates across booking channels (`Booking.com`, `Airbnb`, `Agoda`, `WhatsApp / Direct`).
   - Visual indicator showing automatic cross-channel blocking when a unit is booked on one platform (to prevent double bookings).
   - "Synced with all sites" status badge and color-coded reservation blocks showing Guest Name, Dates, and Source Channel.

3. **Front Desk** (expandable group containing 3 pages):
   - **Arrivals:**
     - **Date Picker** to select the arrival date.
     - Table columns:
       1. Guest Name (clickable — opens Quick Reservation Preview Modal)
       2. Check-out Date
       3. Unit Name
       4. Booking Channel (Airbnb / Booking.com / Agoda / WhatsApp / Direct)
       5. Number of Nights
       6. Clearance Status (`Cleared` / `Not Cleared`) — controlled from the Guest Profile (e.g., `Not Cleared` when passport/ID documents have not been received or verified yet).
       7. Action Button: `Check-in` / تسجيل الوصول
     - **CRITICAL WORKFLOW #1 — Not Cleared Check-in Warning:**
       - If the user clicks `Check-in` while the guest's status is `Not Cleared`, DO NOT immediately complete check-in.
       - Open a **Confirmation Warning Modal** clearly stating that the guest is still `Not Cleared` (e.g., passports/documents unverified) and asking to either **Cancel** or **Confirm Check-in Anyway**. If confirmed, log the override in an `Audit Log`.
     - **CRITICAL WORKFLOW #2 — Quick Reservation Preview Modal:**
       - Clicking on the **Guest Name** opens a clean lightweight modal/drawer showing: Amount Paid (EGP), Check-in Date & Time, Check-out Date & Time, Booking Date, Channel, Nights, Clearance Status, and basic notes.
       - Includes an **`Open Reservation`** button that navigates to the full Reservation Details page (`/reservations/[id]`).
   - **Departures:**
     - Date Picker to filter departing guests for any selected date.
     - Columns: Guest Name, Unit, Channel, Check-out Time, Room/Turnaround Status.
   - **In-House:**
     - List of guests currently staying inside units (Guest Name, Unit, Check-in Date, Check-out Date, Nights Remaining, Clearance Status, Quick Link to Reservation).

4. **AI Inquiries & Inbox** *(LOCKED via Feature Flag: `ENABLE_INBOX = false`)*
   - Architect a clean, extensible `ChannelConnector` abstraction ready for `WhatsApp`, `Airbnb`, `Booking.com`, and future platforms.
   - Because `ENABLE_INBOX` is `false` for Phase 1, display a polished "Coming Soon / Disabled Module" state explaining that the unified inbox will be activated once external channels are connected, while keeping a toggle preview in Settings.

5. **AI Maintenance & Tickets**
   - Maintenance tickets board/list showing Ticket ID, Issue Summary, Unit (Building / Floor / Room), Priority (`High`, `Standard`, `Emergency`), Source (`WhatsApp` / `Manual` / `Inspection`), Assigned Technician, ETA, and Status (`Open` → `Assigned` → `Resolved`).
   - Ticket detail drawer with attached photo placeholder, AI diagnostic notes placeholder, and assignment selector.

6. **Guest CRM**
   - Guest directory with smart filters (`All`, `Not Cleared`, `No stay in 90+ days`, `2+ past stays`, `3+ past stays`).
   - **Guest Profile Page (`/guests/[id]`):**
     - **Passport / Clearance Control:** Toggle/update guest status between `Cleared` and `Not Cleared` (with document verification checklist/upload placeholders). Changing this status MUST immediately reflect in the `Arrivals` table!
     - Lifetime Value (EGP), Total Stays, Preferences, Open Complaints/Tickets.
     - Unified Activity Timeline (Past Stays, Payments, Maintenance Tickets, WhatsApp/Chat logs).
     - Placeholder box for AI-suggested re-engagement messages.

7. **Properties & Units**
   - Manage buildings, apartments/units, capacity, base nightly rate (EGP), and status.
   - **Area Manager Assignment:** Assign each unit to a specific `Area Manager` (`area_manager_id`) so Area Managers can only access their assigned units.

8. **Operations** *(SEPARATE MODULE — LOCKED via Feature Flag: `ENABLE_OPERATIONS_MODULE = false`)*
   - Keep this as a dedicated, separate item in the sidebar.
   - It will later connect to the Mobile Operations App (Live Map tracking of Housekeeping staff, Task Dispatch, Unit Assignments by Area Manager, Photo Proofs, Offline Queue).
   - Because the exact tools (Maps SDK, Background GPS, Push Notifications, Storage) are not finalized yet, keep live integrations disabled behind `ENABLE_OPERATIONS_MODULE = false` and render a clean **Disabled / Architecture Ready** placeholder screen with an `OperationsService` interface prepared for future wiring.

9. **Settings**
   - Language toggle (AR / EN) and Currency preference (EGP).
   - Feature Flags panel showing `ENABLE_INBOX` (OFF) and `ENABLE_OPERATIONS_MODULE` (OFF) with status badges.
   - Integration placeholders for future connections (Airbnb, Booking.com, Agoda, WhatsApp, Maps/GPS, Push Notifications).
   - Audit Log viewer showing recorded overrides (e.g., manual check-ins on `Not Cleared` guests, unit reassignments).

=========================================
4. TECHNICAL ARCHITECTURE & RELIABILITY
=========================================
- **Tech Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + Lucide Icons + clean modular state/mock API layer (ready to swap for Supabase/PostgreSQL or REST/GraphQL).
- **Data Schema to Define (TypeScript types + Mock DB):**
  - `User` (`id`, `name`, `role`: `super_admin | area_manager | housekeeper`, `assignedArea`)
  - `Unit` (`id`, `name`, `building`, `floor`, `areaManagerId`, `status`)
  - `Guest` (`id`, `fullName`, `phone`, `email`, `clearanceStatus`: `cleared | not_cleared`, `passportVerified`, `lifetimeValueEGP`, `totalStays`, `preferences`)
  - `Reservation` (`id`, `guestId`, `unitId`, `channel`, `checkInDate`, `checkOutDate`, `nights`, `bookingDate`, `amountPaidEGP`, `totalAmountEGP`, `status`: `upcoming | checked_in | checked_out | cancelled`, `notes`)
  - `MaintenanceTicket` (`id`, `unitId`, `title`, `priority`, `status`, `assignedTo`, `eta`, `createdAt`)
  - `AuditLog` (`id`, `actorId`, `action`, `entityType`, `entityId`, `details`, `timestamp`)
  - `OperationsTask` (type & service interface stubbed for future activation)
- **Built-in Architectural Readiness:**
  - Idempotency key fields on reservations/webhooks.
  - Row-level filtering helper (`scopeByRole(user, data)`) enforcing `area_manager_id`.
  - Clean separation between UI components, feature flags (`lib/featureFlags.ts`), and data services (`services/*`).

=========================================
5. DELIVERABLES & EXECUTION ORDER
=========================================
1. Provide the proposed folder structure and data schema.
2. Build the design system tokens (Tailwind config + global styles matching the Siwar Stays palette).
3. Implement realistic Mock Data (Egyptian names like Omar Hassan, Lina Mostafa, Karim Salah, Mahmoud Ali; units like Zamalek Tower A6, Nile View Suite B12, Garden City C3; amounts in EGP; mixed `Cleared` and `Not Cleared` guests across today and nearby dates so all Date Pickers work immediately).
4. Implement the Sidebar, Feature Flags, and ALL working pages — paying special attention to the `Overview` Date Picker, the `Arrivals` Date Picker, the `Not Cleared` Check-in Warning Modal, the `Quick Reservation Preview Modal` + `Open Reservation` page, and the `Guest Profile` Clearance toggle syncing live with `Arrivals`.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/181c9876-920f-537f-b49f-42ade5a7709f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
