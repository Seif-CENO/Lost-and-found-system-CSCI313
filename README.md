# Nile University Lost & Found System

[![Tests](https://github.com/Seif-CENO/Lost-and-found-system-CSCI313/actions/workflows/tests.yml/badge.svg)](https://github.com/Seif-CENO/Lost-and-found-system-CSCI313/actions/workflows/tests.yml)

**CSCI313 Software Engineering** project at Nile University.
Admins record items found on campus, students/doctors/staff log in with their Nile University accounts to search and submit claim forms, claims are verified either automatically by the **Checking System** (comparing the University ID on the item with the user's ID) or manually by an **Admin**, and verified owners receive a **Registrar Office pickup email** specifying which IDs to bring.

Full stack, kept simple and dependency-light:

```
Browser (HTML, CSS, JavaScript)  -->  Express server (server.js)  -->  SQLite database (database.sqlite)
          public/                          Node.js                          items, users, sessions,
                                                                            claims, emails
```

## Features

| # | Feature | Pages | Main API endpoints |
| --- | --- | --- | --- |
| 1 | **Accounts & Login System** with email, salted password hash, University ID and account role (`admin`, `student`, `doctor`, `staff`). | `login.html`, `register.html` | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| 2 | **Add & Edit lost items** (admin only), including optional private **Owner University ID** written on the item and a **Require National ID at pickup** flag. | `add-item.html`, `edit-item.html` | `POST /api/items`, `PUT /api/items/:id` |
| 3 | **Mark as recovered & Undo recovery** (admin only; soft removal keeps full history; `doctor` and `staff` have read-only access to the recovered archive). | `index.html`, `recovered.html` | `PATCH /api/items/:id/recover`, `PATCH /api/items/:id/restore`, `GET /api/recovered-items` |
| 4 | **Search & Item details** by Item ID or category, with live **Active Lost Items counter** on the home page. | `index.html`, `search.html`, `item.html` | `GET /api/items`, `GET /api/items/:id` |
| 5 | **Item Claim Form & Checking System / Admin Review**: users submit credentials + proof to either the automatic **Checking System** (compares the item's recorded ID with the student's University ID) or **Registrar Admin Review**. | `claim-item.html`, `claims.html` | `POST /api/items/:id/claims`, `GET /api/claims`, `PATCH /api/claims/:id/approve`, `PATCH /api/claims/:id/reject` |
| 6 | **Registrar Pickup Email Notifications**: once a claim passes the Checking System or Admin approval, an email is sent to the user's bound email instructing them to collect the item from the Registrar Office with their University ID (and National ID when required). | `my-claims.html` | `GET /api/my-claims`, `GET /api/my-emails` |

## Account Roles & Permissions

| Capability | Guest | Student | Doctor / Staff | Admin |
| --- | :---: | :---: | :---: | :---: |
| Browse & search active lost items | Yes | Yes | Yes | Yes |
| Submit an item claim form | — | Yes | Yes | — |
| View own claims & Registrar pickup emails | — | Yes | Yes | Yes |
| View Recovered Items archive | — | — | Yes (read-only) | Yes |
| Add / Edit items, Mark recovered, Undo recovery | — | — | — | Yes |
| Review (Approve / Reject) submitted claims | — | — | — | Yes |

## Sample Accounts (seeded automatically)

| Role | Email | Password | University ID | Demo note |
| --- | --- | --- | --- | --- |
| Admin | `admin@nu.edu.eg` | `admin123` | `ADM-001` | Adds/edits items, undoes recovery, approves claims |
| Student | `student@nu.edu.eg` | `student123` | `241001234` | Matches Item #1 (*Student ID Card*) in the Checking System |
| Doctor | `doctor@nu.edu.eg` | `doctor123` | `DOC-102` | Matches Item #2 (*Casio Calculator*); can view Recovered archive |
| Staff | `staff@nu.edu.eg` | `staff123` | `STF-205` | Can view Recovered archive and submit claims |

## How to run

You need **Node.js** (version 20 or newer, 22/24 LTS recommended). Open a terminal in this folder:

```bash
npm install     # only the first time
npm start
```

Then open **http://localhost:3000** in the browser. Stop the server with `Ctrl + C`.

To reset all items, accounts, claims and emails back to the clean sample data: press **F12**, open the **Console**, type `resetData()` and press Enter.

## Tests and GitHub Actions

```bash
npm test
```

runs the API test suites in `tests/` (`tests/api.test.js` and `tests/auth-and-claims.test.js`) using Node's built-in test runner on isolated temporary databases, so your local `database.sqlite` is never touched.

**GitHub Actions** (`.github/workflows/tests.yml`) runs automatically on every push and pull request: it installs dependencies (`npm ci`), checks every JavaScript file for syntax mistakes (`node --check`), and runs `npm test`.

## Project management (Agile)

- **Backlog and board:** the GitHub Project of this repository (Projects tab): every task is an issue with an assignee, a priority, an estimate, a start date, a target date and a status (Todo, In Progress, Done).
- **Milestones:** Issues tab -> Milestones, also documented in [`docs/milestones.md`](docs/milestones.md).
- **Scrum meeting notes:** [`docs/scrum/`](docs/scrum/).
- **Branches:** `main` is protected. Every feature, bug fix, test or doc update is developed on its own branch, opened as a pull request (`Closes #N`), reviewed by a teammate, verified by GitHub Actions and merged with a merge commit.

## Team

| Member | Main work | GitHub username |
| --- | --- | --- |
| Seif Allah | Project setup, Express server & SQLite database, accounts & auth API, automated API test suites, README, GitHub Project & milestones | [@Seif-CENO](https://github.com/Seif-CENO) |
| Lujine Ahmed | GitHub Actions workflow, layout & theme, role-aware navbar & home counter, My Claims & pickup email inbox, Scrum notes | [@LujiEsmat](https://github.com/LujiEsmat) |
| Abdullah Ayman | API client (`storage.js`), Login & Create Account pages, Add item, Edit item, Owner ID & National ID fields, name length limit | [@abdullahayman000](https://github.com/abdullahayman000) |
| Mustafa Afifi | Mark as recovered, Undo recovery, Search (and bug fix), Item details, Claims & Checking System + pickup email API, Claim form & Admin review board | [@Mustafa-Ahmed578](https://github.com/Mustafa-Ahmed578) |

Course: CSCI313 Software Engineering, Nile University.
