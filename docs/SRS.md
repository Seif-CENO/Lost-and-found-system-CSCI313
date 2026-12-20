# Software Requirements Specification (SRS)
## Nile University Lost & Found System

- **Course:** CSCI313 — Software Engineering (Fall 2026), Nile University
- **Instructor:** Dr. Ossama Adel Ibrahim
- **Version:** 2.0 (Phase 2 Final Release)
- **Repository:** https://github.com/Seif-CENO/Lost-and-found-system-CSCI313
- **Prepared by:** Seif Allah (`@Seif-CENO`), Lujine Ahmed (`@LujiEsmat`), Abdullah Ayman (`@abdullahayman000`), Mustafa Afifi (`@Mustafa-Ahmed578`)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the complete **Functional Requirements (FRs)**, **Non-Functional Requirements (NFRs)**, user roles, system constraints, external interfaces, and requirements traceability for the **Nile University Lost & Found System**. It serves as the authoritative technical contract guiding implementation, automated testing, and deployment across Phase 1 and Phase 2.

### 1.2 Document Conventions
- Requirements follow the IEEE 830 / Sommerville convention using **"The system shall..."** for mandatory behaviors.
- Each Functional Requirement is uniquely numbered **`FR-01`** through **`FR-18`**.
- Each Non-Functional Requirement is uniquely numbered **`NFR-01`** through **`NFR-08`**.
- Priority levels: **High** (core operational requirement) and **Medium** (operational enhancement / reporting).

### 1.3 Project Scope & Objectives
Items misplaced across Nile University (lecture halls, engineering labs, library, cafeteria, sports hall, parking lots) are turned in to campus reception and the Registrar Office. Manual paper logs make it difficult for students and staff to search active items, verify ownership securely, or know when an item is cleared for pickup.

The **Nile University Lost & Found System** provides a centralized, role-based web application that:
1. Allows **Registrar Admins** to record, edit, and manage found items (including any private University ID written on an item and whether a National ID is required at pickup).
2. Allows anyone on campus to browse and search active lost items by **Item ID, item name, category, description, or location found**, with a live **Active Lost Items** counter.
3. Provides **User Accounts & Authentication** bound to an email address, salted password hash, Nile University ID, and role (`admin`, `student`, `doctor`, `staff`).
4. Provides a per-item **Claim Form** verified either automatically by the **Checking System** (comparing the item's recorded University ID against the claimant's account University ID) or manually by a **Registrar Admin**.
5. Automatically dispatches an official **Registrar Office Pickup Email** to verified owners specifying required identification documents (Nile University ID and, when flagged, National ID).

### 1.4 Definitions, Acronyms & Abbreviations

| Term | Definition |
| --- | --- |
| **Checking System** | Automated server subsystem (`evaluateCheckingSystem`) that compares the private `ownerUniversityId` recorded on a found item with the claimant's authenticated `universityId`. |
| **RBAC** | Role-Based Access Control (`guest`, `student`, `doctor`, `staff`, `admin`). |
| **Soft Removal** | Marking an item `status = 'recovered'` with a `recoveredAt` timestamp instead of deleting its database row, preserving audit history and allowing recovery undo (`restore`). |
| **SRS** | Software Requirements Specification. |
| **BVA / EP** | Boundary Value Analysis and Equivalence Partitioning (Chapter 8 software testing techniques). |

---

## 2. Overall Description

### 2.1 Product Perspective
The system is a self-contained three-tier web application:
1. **Presentation Layer (`public/`):** Plain HTML5, CSS3, and vanilla JavaScript pages communicating exclusively via JSON over HTTP (`fetch`).
2. **Application & Domain Layer (`server.js`, `validators.js`):** Node.js / Express REST API enforcing authentication, RBAC, input validation, Checking System verification, and email generation.
3. **Persistence Layer (`database.sqlite` via `better-sqlite3`):** Relational SQLite database storing `users`, `sessions`, `items`, `claims`, and `emails`.

### 2.2 User Classes & Characteristics

| User Role | Authentication | Capabilities & Access Level |
| --- | --- | --- |
| **Guest (Visitor)** | Unauthenticated | Browse home page, view active lost items counter, inspect item details, search/filter active items, register or log in. |
| **Student** | Authenticated (`role = 'student'`) | All Guest capabilities + submit item claim forms to the Checking System or Admin Review + view own claims and Registrar pickup emails (`my-claims.html`). |
| **Doctor / Staff** | Authenticated (`role = 'doctor'` or `'staff'`) | All Student capabilities + read-only access to the **Recovered Items Archive** (`recovered.html`) to assist students in labs/offices. |
| **Registrar Admin** | Authenticated (`role = 'admin'`) | Full item lifecycle control (Add Item, Edit Item, Mark as Recovered, Undo/Restore Recovery), full visibility of private `ownerUniversityId`, Admin Claims Review board (`claims.html`: Approve/Reject + toggle National ID requirement), and system statistics (`/api/stats`). |

### 2.3 Operating Environment
- **Server Runtime:** Node.js v20 LTS or newer (tested on Node.js 22 LTS in GitHub Actions and Node.js 22 Bookworm container in production).
- **Database:** Embedded SQLite 3 (`better-sqlite3`), zero external database daemon required.
- **Client Browsers:** Modern desktop and mobile browsers (Chrome, Edge, Firefox, Safari).

### 2.4 Design & Implementation Constraints
- **Minimal Dependency Footprint:** Only `express` and `better-sqlite3` are used at runtime; cryptography (`crypto.scryptSync`, `crypto.timingSafeEqual`) and testing (`node:test`, `node:assert`) rely strictly on Node.js built-in modules.
- **Zero Plain-Text Passwords:** Passwords must never be stored or returned in plain text.
- **Owner ID Privacy:** A University ID written on a found item (`ownerUniversityId`) must never be exposed in public or non-admin API responses, preventing malicious users from reading the ID and submitting fraudulent claims.

### 2.5 Assumptions & Dependencies
- Admin accounts represent authorized Nile University Registrar personnel and cannot be self-registered from the public Sign Up form.
- On cloud free-tier instances with ephemeral disks, the server automatically creates all 5 SQLite tables and seeds 9 sample items and 4 role accounts on startup so live demonstrations work immediately.

---

## 3. Functional Requirements (FRs)

### 3.1 User Accounts & Authentication

| ID | Priority | Functional Requirement Specification |
| --- | :---: | --- |
| **FR-01** | High | **Account Registration:** The system shall allow new users to register an account (`POST /api/auth/register`) by providing full name (1–100 chars), valid email address, password (>= 6 chars), public role (`student`, `doctor`, or `staff`), and unique Nile University ID (1–40 chars). Duplicate emails, duplicate University IDs, and attempts to self-register as `admin` shall be rejected with HTTP `400`. |
| **FR-02** | High | **User Login:** The system shall authenticate users (`POST /api/auth/login`) by verifying their email (case-insensitive) and password against the stored salted `scrypt` hash, returning a 48-character random hexadecimal session token and safe user profile (excluding `passwordHash`), or HTTP `401` on failure. |
| **FR-03** | High | **Session Verification & Persistence:** The system shall validate `Authorization: Bearer <token>` headers against the `sessions` table on every request and expose `GET /api/auth/me` so the frontend stays authenticated across page loads. |
| **FR-04** | Medium | **User Logout:** The system shall allow logged-in users to terminate their session (`POST /api/auth/logout`), deleting the session token from SQLite and clearing `localStorage` in the browser. |

### 3.2 Lost Item Recording & Lifecycle Management

| ID | Priority | Functional Requirement Specification |
| --- | :---: | --- |
| **FR-05** | High | **Add Lost Item (Admin Only):** The system shall allow an authenticated Admin (`POST /api/items`) to record a found item with `name` (1–100 chars), `category` (`Electronics`, `ID/Cards`, `Books`, `Personal Items`, `Accessories`, `Other`), optional `description`, `locationFound` (required), optional private `ownerUniversityId` (0–40 chars), and `requireNationalId` boolean flag. The system shall automatically assign a sequential integer `id`, `status = 'available'`, and ISO `recordedAt` timestamp. |
| **FR-06** | High | **Edit Lost Item (Admin Only):** The system shall allow an Admin (`PUT /api/items/:id`) to update an item's editable attributes while preserving its original `id`, `status`, `recordedAt`, and `recoveredAt` values. |
| **FR-07** | High | **Mark Item as Recovered — Soft Removal (Admin Only):** The system shall allow an Admin (`PATCH /api/items/:id/recover`) to transition an `available` item to `recovered` and record `recoveredAt` without deleting the item from the database. Attempting to recover an already-recovered item shall return HTTP `400`. |
| **FR-08** | Medium | **Undo Recovery / Restore Item (Admin Only):** The system shall allow an Admin (`PATCH /api/items/:id/restore`) to revert a `recovered` item back to `available` and clear `recoveredAt` to `NULL` if an item was marked recovered by mistake. |

### 3.3 Browsing, Search & Active Counter

| ID | Priority | Functional Requirement Specification |
| --- | :---: | --- |
| **FR-09** | High | **Active Lost Items Home Feed & Live Counter:** The home page (`index.html`) shall display all items with `status = 'available'` sorted newest-first alongside a live counter (`1 Active Lost Item` / `N Active Lost Items`) that increments on add/restore and decrements on recovery/claim approval. |
| **FR-10** | High | **Multi-Field Search & Category Filtering:** The search page (`search.html`) shall filter `available` items by exact numeric **Item ID** when the query consists of digits, or by case-insensitive substring match across **item name, category, description, and location found** for text queries, combinable with category dropdown/tab filters. |
| **FR-11** | Medium | **Item Details & Role-Restricted Recovered Archive:** The system shall display full details of any item on `item.html?id=:id` (hiding `ownerUniversityId` from non-admins, exposing only `hasOwnerId: boolean`) and restrict `GET /api/recovered-items` (`recovered.html`) to `admin`, `doctor`, and `staff` accounts (`401` for guests, `403` for students). |

### 3.4 Item Claim Form & Automatic Checking System

| ID | Priority | Functional Requirement Specification |
| --- | :---: | --- |
| **FR-12** | High | **Submit Item Claim Form:** The system shall allow authenticated `student`, `doctor`, and `staff` users (`POST /api/items/:id/claims`) to submit a claim for an `available` item with their `claimantUniversityId`, `proofDescription` (1–500 chars), and verification target (`checking-system` or `admin`). Claims where `claimantUniversityId` does not match the logged-in user's bound `universityId`, duplicate pending claims by the same user on the same item, claims on recovered items, and claims by `admin` accounts shall be rejected. |
| **FR-13** | High | **Automatic Checking System ID Comparison:** When a claim is submitted to `checking-system` and the item has a non-empty `ownerUniversityId`: (a) if `ownerUniversityId` matches the user's `universityId` (case-insensitive), the system shall immediately mark the claim `approved`, transition the item to `recovered`, reject any other pending claims on that item, and trigger the pickup email; (b) if the IDs do not match, the system shall immediately mark the claim `rejected`. |
| **FR-14** | High | **Fallback Forwarding for Unlabelled Items:** When a claim is submitted to `checking-system` for an item that has no `ownerUniversityId` recorded on it (e.g., an unmarked charger or watch), the system shall keep the claim `pending` and forward it automatically to the Registrar Admin review queue. |

### 3.5 Admin Claims Review & System Overview

| ID | Priority | Functional Requirement Specification |
| --- | :---: | --- |
| **FR-15** | High | **Admin Claim Approval & Rejection:** The system shall allow an Admin to list all claims (`GET /api/claims`), filter by status (`All`, `Pending`, `Approved`, `Rejected`), approve a pending claim (`PATCH /api/claims/:id/approve` — optionally toggling `requireNationalId` and adding a review note, which marks the item `recovered`, auto-rejects competing pending claims on the same item, and sends the pickup email), or reject a pending claim (`PATCH /api/claims/:id/reject`), leaving the item `available`. |
| **FR-16** | Medium | **Health Check & Admin Statistics Endpoints:** The system shall expose `GET /api/health` (public health probe returning `{ status: 'ok', timestamp }`) and `GET /api/stats` (Admin-only counts of available items, recovered items, users, pending/approved/rejected claims, and sent pickup emails, displayed on `claims.html`). |

### 3.6 Registrar Office Pickup Email Notifications

| ID | Priority | Functional Requirement Specification |
| --- | :---: | --- |
| **FR-17** | High | **Automated Pickup Email Dispatch:** Whenever a claim is approved (either by the Checking System or by an Admin), the system shall generate and store an official pickup email addressed to the claimant's bound `user.email` instructing them to visit the **Nile University Registrar Office (Main Building)** and listing required identification: their **Nile University ID** and, when `item.requireNationalId` is enabled, their **National ID (REQUIRED)**. |
| **FR-18** | Medium | **Personal Claims & Emails Inbox:** The system shall allow logged-in users to view their submitted claim statuses (`GET /api/my-claims`) and full Registrar Office pickup emails (`GET /api/my-emails`) on `my-claims.html`. |

---

## 4. Non-Functional Requirements (NFRs)

| ID | Category | Non-Functional Requirement Specification |
| --- | --- | --- |
| **NFR-01** | **Security (Authentication)** | All user passwords shall be hashed with a cryptographically random 16-byte salt using `crypto.scryptSync` (64-byte key length) and verified using constant-time `crypto.timingSafeEqual` to prevent rainbow-table and timing side-channel attacks. |
| **NFR-02** | **Security & Privacy (RBAC)** | Every protected operation shall be enforced server-side via `requireLogin` (`401`) and `requireAdmin` (`403`) middleware—never solely by hiding frontend buttons. `ownerUniversityId` and `passwordHash` shall never be serialized to non-admin clients. |
| **NFR-03** | **Security (Injection & XSS)** | 100% of SQLite queries shall use parameterized prepared statements (`?` placeholders) to prevent SQL Injection, and all user-supplied text rendered into HTML shall pass through `esc()` / `escapeHtml()` to prevent Cross-Site Scripting (XSS). |
| **NFR-04** | **Performance** | Local API endpoints (`/api/items`, `/api/health`, `/api/stats`, claim evaluation) shall respond in under **100 ms** for datasets up to 10,000 items using synchronous prepared statements in `better-sqlite3`. |
| **NFR-05** | **Reliability & Auditability** | Found items shall use soft removal (`status = 'recovered'`) rather than destructive deletion so every item and claim maintains a complete timestamped audit trail (`recordedAt`, `recoveredAt`, `createdAt`, `reviewedAt`, `checkedBy`). |
| **NFR-06** | **Usability** | Any campus user shall be able to search active lost items or submit a claim form in **3 clicks or fewer** using a consistent Nile University navy-and-white responsive layout with clear validation error messages. |
| **NFR-07** | **Maintainability & Testability** | Pure validation and Checking System decision rules shall be isolated in `validators.js`, enabling fast unit testing alongside HTTP integration tests (`npm test` executes 42 automated tests against isolated temporary SQLite databases in under 3 seconds). |
| **NFR-08** | **Portability & CI/CD Availability** | The application shall run identically on Windows, macOS, Linux, Docker (`Dockerfile`), and cloud PaaS (`render.yaml`), verified automatically on every push and Pull Request by GitHub Actions (`.github/workflows/tests.yml`) and deployed online with a live `/api/health` check. |

---

## 5. External Interface Summary

### 5.1 User Interface Pages (`public/`)

| Page | Access | Purpose |
| --- | --- | --- |
| `index.html` | Public (role-aware actions) | Active Lost Items grid, live counter, quick recover/claim buttons |
| `search.html` | Public | Keyword/ID/location search results and category tabs |
| `item.html` | Public (role-aware actions) | Single item details, Edit/Recover/Restore (Admin) or Claim link |
| `login.html` | Public | Email & password sign-in + seeded demo credentials box |
| `register.html` | Public | New Student / Doctor / Staff account registration |
| `add-item.html` | Admin only | Form to record a newly found item (+ private Owner ID & National ID flag) |
| `edit-item.html` | Admin only | Form to edit an existing item's metadata |
| `recovered.html` | Admin, Doctor, Staff | Archive of recovered items (Restore button shown only to Admin) |
| `claim-item.html` | Student, Doctor, Staff | Per-item claim form routed to Checking System or Admin Review |
| `claims.html` | Admin only | Live system stats bar + Pending/Approved/Rejected claims review board |
| `my-claims.html` | Logged-in users | User's personal submitted claims history and Registrar pickup email inbox |

### 5.2 REST API Endpoints (`server.js`)

| Method & Path | Auth | Description |
| --- | --- | --- |
| `POST /api/auth/register` | Public | Create `student`, `doctor`, or `staff` account and start session |
| `POST /api/auth/login` | Public | Authenticate email + password and issue Bearer token |
| `POST /api/auth/logout` | Optional | Invalidate current Bearer session token |
| `GET /api/auth/me` | Logged in | Return current authenticated user profile |
| `GET /api/items` | Public | List items (`ownerUniversityId` stripped for non-admins) |
| `GET /api/items/:id` | Public | Get single item (`404` if missing) |
| `GET /api/recovered-items` | Admin/Doctor/Staff | List recovered archive ordered by `recoveredAt DESC` |
| `POST /api/items` | Admin | Create new lost item (`201`) |
| `PUT /api/items/:id` | Admin | Update item metadata (`200`) |
| `PATCH /api/items/:id/recover` | Admin | Mark item as `recovered` |
| `PATCH /api/items/:id/restore` | Admin | Undo recovery back to `available` |
| `POST /api/items/:id/claims` | Student/Doctor/Staff | Submit claim form to Checking System or Admin |
| `GET /api/my-claims` | Logged in | List current user's submitted claims |
| `GET /api/my-emails` | Logged in | List Registrar pickup emails sent to current user |
| `GET /api/claims` | Admin | List all claims joined with item and user metadata |
| `PATCH /api/claims/:id/approve` | Admin | Approve pending claim, mark item recovered, send pickup email |
| `PATCH /api/claims/:id/reject` | Admin | Reject pending claim with optional review note |
| `GET /api/health` | Public | Liveness & CI/CD deployment probe |
| `GET /api/stats` | Admin | Aggregate counts across items, users, claims, and emails |
| `POST /api/reset` | Demo utility | Reset database tables back to clean seeded sample data |

---

## 6. Requirements Traceability Matrix (RTM) & Conclusion

### 6.1 Requirements Traceability Matrix

| Requirement | Implementation Module(s) | Automated Verification Suite |
| --- | --- | --- |
| **FR-01, FR-02, FR-03, FR-04** | `validators.js`, `server.js`, `login.js`, `register.js`, `storage.js` | `tests/unit.test.js`, `tests/auth-and-claims.test.js` |
| **FR-05, FR-06** | `validators.js`, `server.js`, `add-item.js`, `edit-item.js`, `forms.js` | `tests/unit.test.js`, `tests/api.test.js` |
| **FR-07, FR-08** | `server.js`, `recovery.js`, `recovered.js`, `item.js` | `tests/api.test.js` |
| **FR-09, FR-10, FR-11** | `server.js`, `home.js`, `search.js`, `item.js`, `layout.js` | `tests/api.test.js`, `tests/auth-and-claims.test.js` |
| **FR-12, FR-13, FR-14** | `validators.js` (`evaluateCheckingSystem`), `server.js`, `claim-item.js` | `tests/unit.test.js`, `tests/auth-and-claims.test.js`, `tests/security-and-edge.test.js` |
| **FR-15, FR-16** | `server.js`, `claims.js`, `storage.js` | `tests/auth-and-claims.test.js`, `tests/security-and-edge.test.js` |
| **FR-17, FR-18** | `server.js` (`sendPickupEmail`), `my-claims.js` | `tests/auth-and-claims.test.js` |
| **NFR-01, NFR-02, NFR-03** | `validators.js`, `server.js`, `cards.js` (`esc`), `layout.js` (`escapeHtml`) | `tests/unit.test.js`, `tests/security-and-edge.test.js` |
| **NFR-04, NFR-05, NFR-06** | `server.js`, `public/css/*.css`, `public/js/*.js` | `tests/api.test.js`, `tests/security-and-edge.test.js` |
| **NFR-07, NFR-08** | `validators.js`, `.github/workflows/tests.yml`, `render.yaml`, `Dockerfile` | GitHub Actions CI/CD (`Build and test` + `Deploy live application`) |

### 6.2 Conclusion
All **18 Functional Requirements** and **8 Non-Functional Requirements** specified in this SRS have been implemented, peer-reviewed via feature-branch Pull Requests, verified by **42 automated unit, integration, and security tests**, modeled in [`docs/diagrams.md`](diagrams.md), tracked across 5 Agile Scrum sprints ([`docs/SCRUM-MEETING-MINUTES.md`](SCRUM-MEETING-MINUTES.md)), and deployed live via an automated GitHub Actions CI/CD pipeline.
