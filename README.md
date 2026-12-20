# Nile University Lost & Found System

[![CI/CD Pipeline](https://github.com/Seif-CENO/Lost-and-found-system-CSCI313/actions/workflows/tests.yml/badge.svg)](https://github.com/Seif-CENO/Lost-and-found-system-CSCI313/actions/workflows/tests.yml)

**CSCI313: Software Engineering** project at **Nile University** (Phase 1 & Phase 2).
A full-stack campus Lost & Found web application where Registrar Admins record found items, students/doctors/staff sign in with role-based Nile University accounts to search items and submit claim forms, claims are verified either automatically by the **Checking System** (comparing the private University ID written on the item with the claimant's account ID) or manually by a **Registrar Admin**, and verified owners automatically receive a **Registrar Office pickup email** listing which IDs to bring.

## Live Deployed Application

- **Live Web App:** https://lost-and-found-system-csci313-production.up.railway.app
- **Live Health Check Endpoint:** https://lost-and-found-system-csci313-production.up.railway.app/api/health

*(Note: Free cloud instances sleep after 15 minutes of inactivity; the first load after sleeping may take ~30–40 seconds to wake up.)*

## Architecture Overview

```
Browser (HTML, CSS, Vanilla JS)  -->  Express REST API (server.js + validators.js)  -->  SQLite (database.sqlite)
           public/                                Node.js >= 20                           items, users, sessions,
     11 role-aware pages                   RBAC, Checking System, Emails                      claims, emails
```

## Engineering & Agile Documentation (Phase 2)

| Document | Contents |
| --- | --- |
| [**Software Requirements Specification (`docs/SRS.md`)**](docs/SRS.md) | 18 Functional Requirements (`FR-01`–`FR-18`), 8 Non-Functional Requirements (`NFR-01`–`NFR-08`), user roles, constraints, API specs & Requirements Traceability Matrix |
| [**System Design & UML Diagrams (`docs/diagrams.md`)**](docs/diagrams.md) | Mermaid **Use Case Diagram**, **Class Diagram**, **2 Sequence Diagrams**, **2 State Machine Diagrams**, **Database ER Diagram**, and **Architecture & CI/CD Diagram** |
| [**Scrum Meeting Minutes (`docs/SCRUM-MEETING-MINUTES.md`)**](docs/SCRUM-MEETING-MINUTES.md) | Consolidated Scrum cycles & meeting minutes across Sprints 1–5 (attendees, previous work, problems faced & how the team solved them together) + individual logs in [`docs/scrum/`](docs/scrum/) |
| [**Milestones & Definition of Done (`docs/milestones.md`)**](docs/milestones.md) | All 5 project milestones from Sprint 1 setup through Phase 2 DevOps & live deployment |
| [**CI/CD & Deployment Guide (`docs/DEPLOYMENT.md`)**](docs/DEPLOYMENT.md) | GitHub Actions CI/CD workflow, Render Blueprint (`render.yaml`), and Student Pack Docker container setup (`Dockerfile`) |

## Features

| # | Feature | Pages | Main API Endpoints |
| --- | --- | --- | --- |
| 1 | **Accounts & Login System** with email, salted `crypto.scryptSync` password hash, University ID, and role (`admin`, `student`, `doctor`, `staff`). | `login.html`, `register.html` | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| 2 | **Add & Edit Lost Items** (Admin only), including optional private **Owner University ID** written on the item and a **Require National ID at pickup** flag. | `add-item.html`, `edit-item.html` | `POST /api/items`, `PUT /api/items/:id` |
| 3 | **Mark as Recovered & Undo Recovery** (Admin only; soft removal keeps full history; `doctor` and `staff` have read-only access to the Recovered archive). | `index.html`, `recovered.html` | `PATCH /api/items/:id/recover`, `PATCH /api/items/:id/restore`, `GET /api/recovered-items` |
| 4 | **Multi-Field Search & Live Counter** by Item ID, item name, location found, description, or category, plus a live **Active Lost Items** counter on the home page. | `index.html`, `search.html`, `item.html` | `GET /api/items`, `GET /api/items/:id` |
| 5 | **Item Claim Form & Automatic Checking System**: users submit credentials + proof to either the **Checking System** (compares the item's recorded ID with the user's University ID) or **Registrar Admin Review**. | `claim-item.html`, `claims.html` | `POST /api/items/:id/claims`, `GET /api/claims`, `PATCH /api/claims/:id/approve`, `PATCH /api/claims/:id/reject` |
| 6 | **Registrar Pickup Email Notifications**: once a claim passes the Checking System or Admin approval, an official email is sent to the user's bound email instructing them to visit the Registrar Office with their University ID (and National ID when required). | `my-claims.html` | `GET /api/my-claims`, `GET /api/my-emails` |
| 7 | **System Health & Admin Statistics Dashboard**: live metrics strip on the Admin Claims page + `/api/health` deployment probe. | `claims.html` | `GET /api/health`, `GET /api/stats` |

## Account Roles & Permissions

| Capability | Guest | Student | Doctor / Staff | Admin |
| --- | :---: | :---: | :---: | :---: |
| Browse & search active lost items | Yes | Yes | Yes | Yes |
| Submit an item claim form | — | Yes | Yes | — |
| View own claims & Registrar pickup emails | — | Yes | Yes | Yes |
| View Recovered Items archive | — | — | Yes (read-only) | Yes |
| Add / Edit items, Mark recovered, Undo recovery | — | — | — | Yes |
| Review (Approve / Reject) claims & view `/api/stats` | — | — | — | Yes |

## Sample Accounts (Seeded Automatically)

| Role | Email | Password | University ID | Demo Note |
| --- | --- | --- | --- | --- |
| **Admin** | `admin@nu.edu.eg` | `admin123` | `ADM-001` | Adds/edits items, undoes recovery, reviews claims & views stats |
| **Student** | `student@nu.edu.eg` | `student123` | `241001234` | Matches Item #1 (*Student ID Card*) in the Checking System |
| **Doctor** | `doctor@nu.edu.eg` | `doctor123` | `DOC-102` | Matches Item #2 (*Casio Calculator*); can view Recovered archive |
| **Staff** | `staff@nu.edu.eg` | `staff123` | `STF-205` | Can view Recovered archive and submit claims |

## Local Setup Instructions

Requires **Node.js** v20 or newer (v22 LTS recommended).

```bash
git clone https://github.com/Seif-CENO/Lost-and-found-system-CSCI313.git
cd Lost-and-found-system-CSCI313
npm install
npm start
```

Open **http://localhost:3000** in your browser. Stop the server with `Ctrl + C`.
To reset all items, accounts, claims, and pickup emails back to the clean initial dataset during a demo, open the browser console (`F12`), type `resetData()`, and press Enter.

## Automated Testing & CI/CD

```bash
npm test
```

Runs **42 automated tests** across 4 structured test suites using Node's built-in test runner on isolated temporary SQLite databases (your local `database.sqlite` is never modified):

- **`tests/unit.test.js` (11 unit tests):** Equivalence Partitioning, Boundary Value Analysis (0/1/100/101-char names, 5/6-char passwords, 40/41-char University IDs), salted password verification, and Checking System Decision Table rules against `validators.js`.
- **`tests/api.test.js` (16 integration tests):** Core item CRUD, Active Lost Items counter updates, soft-removal recovery, undo/restore, and Admin RBAC guards.
- **`tests/auth-and-claims.test.js` (8 integration tests):** Registration, login/logout session lifecycle, private `ownerUniversityId` masking, Checking System match/mismatch, Admin approval/rejection, and Registrar pickup email content.
- **`tests/security-and-edge.test.js` (7 security & edge-case tests):** SQL injection payloads, forged Bearer tokens, competing pending claims auto-rejection, claim boundary checks, `/api/health`, `/api/stats`, and `/api/reset`.

**GitHub Actions** (`.github/workflows/tests.yml`) runs `Build and test` on every push and Pull Request, and runs `Deploy live application` automatically whenever a PR is merged into `main`.

## Team

| Member | Main Contributions (Phase 1 & Phase 2) | GitHub |
| --- | --- | --- |
| **Seif Allah** | Project setup, Express server & SQLite database, accounts & auth API, pure `validators.js` + `/api/health` & `/api/stats`, core & auth API test suites, `README.md` & deployment docs, GitHub Project & milestones | [@Seif-CENO](https://github.com/Seif-CENO) |
| **Lujine Ahmed** | GitHub Actions CI/CD pipeline, `render.yaml` & `Dockerfile`, layout & theme, role-aware navbar & home counter, My Claims & pickup email inbox, consolidated Scrum meeting minutes | [@LujiEsmat](https://github.com/LujiEsmat) |
| **Abdullah Ayman** | API client (`storage.js`), Login & Create Account pages, Add & Edit Item pages, Owner ID & National ID fields, name length validation, Chapter 8 unit & security test suites (`unit.test.js`, `security-and-edge.test.js`), Software Requirements Specification (`docs/SRS.md`) | [@abdullahayman000](https://github.com/abdullahayman000) |
| **Mustafa Afifi** | Mark as recovered, Undo recovery, Multi-field keyword/location Search, Item details page, Claims & Checking System + pickup email API, Claim form & Admin review board with live stats bar, UML & Use Case diagrams (`docs/diagrams.md`) | [@Mustafa-Ahmed578](https://github.com/Mustafa-Ahmed578) |

Course: CSCI313 Software Engineering — Nile University.
