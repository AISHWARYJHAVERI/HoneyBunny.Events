# HoneyBunny — Event Management CRM

Event-management CRM on Firebase (Auth + Cloud Firestore + Hosting), built with React, Vite and Tailwind CSS.

**Live:** https://honeybunny-events.web.app (the old https://hunnybunny-events.web.app and https://eventflow-crm-2611.web.app addresses forward here) · **Firebase project:** `eventflow-crm-2611` (project IDs can't be renamed)

## Features
- **Accounts & workspaces** — email/password sign-up, email verification, password reset and password change. Each organization is its own isolated workspace; one user can belong to several and switch between them.
- **Team & roles** — Admin, Manager, Member, Viewer. Admins invite people by email; invitees must verify their email before they can join.
- **Events** — status, dates, venue, capacity, budget, linked client. Grid and list views, filters, CSV export.
- **Event detail** — one workspace per event with these tabs:
  - **Guests & RSVP** — guest list (bulk paste, groups, +1s, check-in, CSV export) and a personal **public RSVP link** per guest. Guests reply without logging in (attendance, +1s, dietary needs, arrival details, pick-up request), and their answers sync back into the guest list.
  - **Hospitality** — arrivals and pick-ups, departures and drops, hotel rooms and nights, dietary and accessibility requests; tick guests to create a pick-up or drop in one click.
  - **Pick-up & Drop** — trips (pick-up, drop, transfer, tour) with vehicle, driver, seats, assigned passengers, status and cost, plus WhatsApp trip sheets to drivers and confirmations to passengers.
  - **Crew** — production, management, hospitality, logistics, décor, marketing, security, catering and AV teams with roles, call times and WhatsApp call sheets.
  - **Schedule & Tours** — run of show and itinerary as a day-by-day timeline.
  - **Production & Décor** — décor, stage, lighting, sound, florals, signage and furniture, tracked from planned to installed, with vendors and costs.
  - **Marketing** — campaigns by channel with status, launch date, budget and target reach.
  - **Tasks** and **Budget** (expenses, paid/unpaid, over-budget tracking).
- **Logistics** — a dispatch board for every trip across all events: today/tomorrow/upcoming views, trips without a driver, live status, and WhatsApp to drivers and guests.
- **WhatsApp** — editable message templates sent through official click-to-chat links, an org-wide default country code, and every send recorded in the audit log.
- **Pipeline** — drag-and-drop lead stages; "Convert to event" creates the client contact and a confirmed event.
- **Calendar** — month view of events and task due dates.
- **Contacts, Vendors, Tasks** — searchable lists with filters; tasks also have a list view, a board view and a "My tasks" filter.
- **Dashboard** — KPIs, upcoming events, tasks due, pipeline by stage, recent activity.
- **Audit log** — append-only record of every change (Admins/Managers).

## Security
- `firestore.rules` enforces tenant isolation (only members can read an org), role-based write/delete, field whitelists, type/size/enum validation, unspoofable `createdBy`/timestamps, invite-only joining with the exact invited role, owner protection, and an immutable audit log.
- `npm run test:rules` runs 72 attack/allow cases against the emulator (tenant isolation, roles, field validation, audit log, operations modules, and the anonymous RSVP flow).
- Public RSVP pages use unguessable tokens. A guest can read and answer only their own invitation; they can't list invitations, see other guests or change event details.
- Hosting sends CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy and Permissions-Policy headers.
- CSV exports neutralise spreadsheet formula injection; external links are protocol-checked.

## Performance
- The startup bundle holds only React, Firebase Auth and the UI kit. Every screen is a separate file that loads when it's opened.
- Firestore (the largest library) loads only after sign-in, so the login and sign-up pages stay light.
- Vendor libraries are split into their own long-cached files, so after a deploy returning visitors only re-download the app code.
- A Firestore offline cache (IndexedDB) shows data instantly on repeat visits; it's cleared on sign-out.
- The main pages are prefetched in the background once the app is idle, there's an instant splash screen, and connections to Firebase are opened early.
- App pages are never cached, so every visit gets the latest deploy; hashed assets are cached for a year.

## Develop
```bash
npm install
npm run emulators      # Auth + Firestore emulators (needs Java 11+)
npm run dev:emu        # app on http://localhost:5173 against the emulators
npm run test:rules     # security-rules test suite (emulators must be running)
```
Emulator-only test accounts are in `emulator-test-users.json`. `node scripts/seed-emulator.mjs` fills the emulator with a demo event including guests, trips, crew, schedule, décor and campaigns.

## Deploy
```bash
npm run deploy         # vite build && firebase deploy (hosting + rules + indexes + auth)
```
