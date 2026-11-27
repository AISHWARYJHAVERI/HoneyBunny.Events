# EventFlow CRM

Event-management CRM on Firebase (Auth + Cloud Firestore + Hosting), built with React, Vite and Tailwind CSS.

**Live:** https://eventflow-crm-2611.web.app · **Firebase project:** `eventflow-crm-2611`

## Features
- **Accounts & workspaces** — email/password sign-up, email verification, password reset and password change. Each organization is its own isolated workspace; one user can belong to several and switch between them.
- **Team & roles** — Admin, Manager, Member, Viewer. Admins invite people by email; invitees must verify their email before they can join.
- **Events** — status, dates, venue, capacity, budget, linked client. Grid and list views, filters, CSV export.
- **Event detail** — guests (bulk paste, RSVP, check-in, CSV export), tasks, and budget/expenses (vendor, paid/unpaid, over-budget tracking).
- **Pipeline** — drag-and-drop lead stages; "Convert to event" creates the client contact and a confirmed event.
- **Calendar** — month view of events and task due dates.
- **Contacts, Vendors, Tasks** — searchable lists with filters; tasks also have a list view, a board view and a "My tasks" filter.
- **Dashboard** — KPIs, upcoming events, tasks due, pipeline by stage, recent activity.
- **Audit log** — append-only record of every change (Admins/Managers).

## Security
- `firestore.rules` enforces tenant isolation (only members can read an org), role-based write/delete, field whitelists, type/size/enum validation, unspoofable `createdBy`/timestamps, invite-only joining with the exact invited role, owner protection, and an immutable audit log.
- `npm run test:rules` runs 46 attack/allow cases against the emulator.
- Hosting sends CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy and Permissions-Policy headers.
- CSV exports neutralise spreadsheet formula injection; external links are protocol-checked.

## Develop
```bash
npm install
npm run emulators      # Auth + Firestore emulators (needs Java 11+)
npm run dev:emu        # app on http://localhost:5173 against the emulators
npm run test:rules     # security-rules test suite (emulators must be running)
```
Emulator-only test accounts are in `emulator-test-users.json`.

## Deploy
```bash
npm run deploy         # vite build && firebase deploy (hosting + rules + indexes + auth)
```
