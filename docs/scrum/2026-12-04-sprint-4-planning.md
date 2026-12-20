# Scrum meeting - 2026-12-04 - Sprint 4 planning (Accounts, Claims & Pickup Emails)

- **Type:** Sprint planning
- **Sprint / milestone:** Sprint 4 - Accounts, Claims & Pickup Emails
- **Attendees:** Seif Allah, Lujine Ahmed, Abdullah Ayman, Mustafa Afifi
- **Where:** Online (Discord / Teams)
- **Notes written by:** Lujine Ahmed

## Sprint goal

Extend the Lost & Found system with role-based user accounts (`admin`, `student`, `doctor`, `staff`), email + password login, per-item claim forms verified by either the automatic **Checking System** (comparing the item's recorded University ID with the user's University ID) or a **Registrar Admin**, and automatic **Registrar Office pickup emails** listing required ID documents (University ID and, when required, National ID).

## Work split (2 branches per member)

| Member | Issues & branches |
| --- | --- |
| Seif Allah (`@Seif-CENO`) | Accounts, sessions & role-permissions API (`feature/accounts-and-auth-api`); Automated tests for auth, claims & emails + updated README (`test/auth-and-claims-tests`) |
| Abdullah Ayman (`@abdullahayman000`) | Session-aware API client, Login and Create Account pages (`feature/login-and-register`); Owner University ID & National ID fields on Add/Edit Item (`feature/item-owner-id-fields`) |
| Lujine Ahmed (`@LujiEsmat`) | Role-aware navbar, badges and home page actions (`feature/role-based-ui`); My Claims & Registrar Pickup Emails inbox + Sprint 4 Scrum notes (`feature/my-claims-and-inbox`) |
| Mustafa Afifi (`@Mustafa-Ahmed578`) | Claims, Checking System & pickup email API + role-aware item/recovered pages (`feature/claims-checking-and-email-api`); Claim Item form & Admin Claims Review page (`feature/claim-form-and-admin-review`) |

## Key engineering decisions

- **Keep dependencies minimal:** Hash passwords with Node's built-in `crypto.scryptSync` (salted) and store sessions in SQLite so zero new npm libraries are required.
- **Keep Owner University ID private:** `GET /api/items` only sends `hasOwnerId: true/false` to non-admins so nobody can read another student's ID from the browser and spoof a claim.
- **Built-in email outbox/inbox:** Pickup emails are stored in SQLite (`emails` table) bound to the user's email and displayed in **My Claims & Emails**, so demos and automated CI tests work offline with zero external SMTP credentials.

## Action items

| Action | Owner | Due |
| --- | --- | --- |
| Create Sprint 4 milestone and issues on the GitHub Project board | everybody | 2026-12-04 |
| Merge Rounds 1–3 (auth backend, login/register, role UI) | Seif, Abdullah, Lujine | 2026-12-05 |
| Merge Rounds 4–6 (claims, checking system, inbox, tests & README) | everybody | 2026-12-06 |
