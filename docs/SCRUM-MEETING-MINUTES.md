# Scrum Cycles & Consolidated Meeting Minutes
## Nile University Lost & Found System (CSCI313 — Software Engineering)

- **Repository:** https://github.com/Seif-CENO/Lost-and-found-system-CSCI313
- **Sprint Cadence:** 5 Agile Sprint cycles across Phase 1 and Phase 2, with **weekly team Scrum meetings** held right after our CSCI313 lab session on campus plus mid-sprint syncs on Discord/Teams.
- **Scrum Team (100% attendance across all meetings):**
  - **Seif Allah** (`@Seif-CENO`) — Product Owner, Team Leader & Backend/Testing Developer
  - **Lujine Ahmed** (`@LujiEsmat`) — Scrum Master, DevOps/CI-CD & Frontend Developer
  - **Abdullah Ayman** (`@abdullahayman000`) — Full-Stack Developer, Testing & Requirements Engineer
  - **Mustafa Afifi** (`@Mustafa-Ahmed578`) — Full-Stack Developer, Search/Claims & System Modeling Engineer

---

## Overview of Sprint Cycles

| Sprint | Dates | Sprint Goal | Issues / PRs Merged | Status |
| --- | --- | --- | :---: | --- |
| **Sprint 1** | Nov 22 – Nov 30, 2026 | Project setup, GitHub Actions CI, Express + SQLite server, layout/theme, `storage.js` API client | 5 PRs | Done |
| **Sprint 2** | Nov 30 – Dec 01, 2026 | Core Lost & Found demo: Home counter, Add/Edit item, Mark Recovered, Undo Recovery, Search, Item Details | 7 PRs | Done |
| **Sprint 3** | Dec 01 – Dec 02, 2026 | Quality, bug fixes (case-insensitive search, counter grammar, 100-char name limit, item details script fix), core API tests, README | 7 PRs | Done |
| **Sprint 4** | Dec 04 – Dec 06, 2026 | Role-based Accounts (`admin`, `student`, `doctor`, `staff`), Login/Register, Claim Form, Automatic Checking System, Admin Review & Registrar Pickup Emails | 8 PRs (2 per member) | Done |
| **Sprint 5 (Phase 2)** | Dec 14 – Dec 20, 2026 | `validators.js` & `/api/health` + `/api/stats`, keyword/location search, 42-test Chapter 8 suite, SRS, UML/Use Case diagrams, CI/CD & live cloud deployment | 8 PRs (2 per member) | Done |

---

## Meeting 1 — Sprint 1 Kickoff & Architecture Planning
- **Date & Location:** November 22 / November 30, 2026 — Nile University Campus (after lab) & Discord
- **Attendees:** Seif Allah, Lujine Ahmed, Abdullah Ayman, Mustafa Afifi (all present)
- **What had been done before:** Project idea approved (Nile University Lost & Found System); empty GitHub repository created (`Lost-and-found-system-CSCI313`).
- **Topics discussed:**
  - Chose a clean, lightweight stack (HTML/CSS/JS + Express + `better-sqlite3` single-file database) so every teammate could run `npm install && npm start` without setting up external database servers.
  - Agreed on strict **Feature-First Git Workflow**: protect `main` with required Pull Request review + required status check (`Build and test`) + merge commits so every student's individual commit history remains clearly visible.
  - Divided Sprint 1 setup tasks across Seif (`package.json`, `server.js`), Lujine (`.github/workflows/tests.yml`, `layout.js`), and Abdullah (`storage.js`).
- **Problems faced & how we discussed and solved them together:**
  1. **CI running before `package.json` existed on a parallel branch:** When Lujine branched `ci/github-actions` early, `npm ci` needed `package.json` and `package-lock.json` from Seif's `setup/project-setup` PR. *Solution:* We discussed the branch order together, merged `setup/project-setup` into `main` first, merged `main` into Lujine's branch (`git merge origin/main`), and added `--if-present` to `npm run test --if-present` so CI passed cleanly even before the Sprint 3 test suite was added.
  2. **Unfamiliarity with GitHub branch protection & PR reviews:** *Solution:* Seif documented our exact branch ruleset and step-by-step Git commands so nobody ever pushed directly to `main`.

---

## Meeting 2 — Sprint 2 Review & Sprint 3 Quality Planning
- **Date & Location:** December 1, 2026 — Nile University Campus (after lab session)
- **Attendees:** Seif Allah, Lujine Ahmed, Abdullah Ayman, Mustafa Afifi (all present)
- **What had been finished in Sprint 1 & Sprint 2:**
  - Express REST API + SQLite `items` table with 9 realistic Nile University sample items.
  - Home page with live Active Lost Items counter (Lujine), Add & Edit Item pages (Abdullah), and Mark as Recovered, Undo Recovery, Search, and Item Details pages (Mustafa).
- **Topics discussed:**
  - Tested every user flow together in the browser to find bugs before Phase 1 evaluation.
  - Planned Sprint 3 bug-fix issues, automated API tests (`tests/api.test.js`), and Agile documentation.
- **Problems faced & how we discussed and solved them together:**
  1. **Search bug with lowercase category names:** Mustafa and Abdullah noticed during testing that typing `"electronics"` in lowercase into the search box returned 0 items because the initial check compared exact case. *Solution:* Opened a dedicated bug issue on GitHub and Mustafa fixed `public/js/search.js` on branch `fix/search-case-insensitive` using `.toLowerCase().includes(...)`.
  2. **Unbounded item names & counter grammar (`"1 Active Lost Items"`):** Long item titles stretched card layouts, and having 1 item displayed plural text. *Solution:* Abdullah added a 100-character limit on both form inputs and `server.js` (`feature/item-name-limit`), and Lujine fixed singular/plural label rendering (`fix/counter-singular-label`).

---

## Meeting 3 — Phase 1 Retrospective & Hotfix Review
- **Date & Location:** December 2, 2026 — Online sync (Discord)
- **Attendees:** Seif Allah, Lujine Ahmed, Abdullah Ayman, Mustafa Afifi (all present)
- **What had been finished previously:** All 18 Sprint 1–3 branches merged into `main`; 16 automated API tests passing in GitHub Actions.
- **Problems faced & how we discussed and solved them together:**
  1. **Missing script file on Item Details page:** While clicking through `item.html?id=1`, we discovered `public/js/item.js` had not been staged in the earlier `feature/item-details-page` commit, leaving the details box blank. *Solution:* Mustafa immediately created branch `fix/item-details-script`, committed `public/js/item.js`, had it reviewed, and merged PR #38 so the Phase 1 demo worked end-to-end.
  2. **Accidental username swap on a quick web patch (`Seif-CENO-patch-1`):** A draft edit in the GitHub web editor accidentally swapped Abdullah's and Mustafa's GitHub links in `README.md`. *Solution:* Caught during peer inspection; we left the unmerged patch off `main` and fixed the team table cleanly via reviewed PR in Sprint 4.

---

## Meeting 4 — Sprint 4 Planning & Review (Accounts, Checking System & Emails)
- **Date & Location:** December 4 – December 6, 2026 — After lab & Discord voice call
- **Attendees:** Seif Allah, Lujine Ahmed, Abdullah Ayman, Mustafa Afifi (all present)
- **What had been finished previously:** Complete Phase 1 Lost & Found baseline + 16 API tests.
- **Topics discussed:**
  - Designed the role-based Account System (`admin`, `student`, `doctor`, `staff`), Login & Registration pages, per-item Claim Form, the automatic **Checking System** (ID matching), Admin Claims Review board, and **Registrar Office Pickup Emails**.
  - Assigned **2 feature branches per student** (8 PRs total across Seif, Abdullah, Lujine, and Mustafa).
- **Problems faced & how we discussed and solved them together:**
  1. **Privacy leak risk if `ownerUniversityId` was sent to the browser:** If `GET /api/items` returned the student ID written on a lost card or calculator, anyone could press F12, read the ID, and pass the Checking System fraudulently! *Solution:* We discussed this together and updated `formatItem(row, req.user)` in `server.js` so `ownerUniversityId` is **only** included when `req.user.role === 'admin'`; all other users only receive `hasOwnerId: true/false`.
  2. **Upgrading existing local `database.sqlite` files without crashing:** Teammates already had Phase 1 `database.sqlite` files missing the new `ownerUniversityId` and `requireNationalId` columns. *Solution:* Added automatic startup migration checks (`db.pragma('table_info(items)')` + `ALTER TABLE items ADD COLUMN ...`) so old databases upgraded seamlessly.
  3. **Testing pickup emails reliably in GitHub Actions without SMTP secrets:** External SMTP servers require secret API keys and can fail or hit rate limits in CI. *Solution:* Built `sendPickupEmail()` to store complete official Registrar Office emails in SQLite (`emails` table) bound to `user.email` and display them in the user's **My Claims & Emails** inbox (`my-claims.html`), making both live demos and automated tests (`tests/auth-and-claims.test.js`, 24 tests) 100% deterministic.

---

## Meeting 5 — Sprint 5 (Phase 2) Engineering, Testing, Modeling & Live Deployment
- **Date & Location:** December 18, 2026 — Nile University Campus (after lab) & Online final check (December 20, 2026)
- **Attendees:** Seif Allah, Lujine Ahmed, Abdullah Ayman, Mustafa Afifi (all present)
- **What had been finished previously:** All Sprint 1–4 features (accounts, roles, items, claims, Checking System, admin review, pickup emails) and 24 passing API tests.
- **Topics discussed:**
  - Reviewed Dr. Ossama's Phase 2 requirements and lecture guidance:
    - Feature-first Git workflow with at least 2 features/branches per student.
    - Chapter 8 comprehensive testing (Unit + Boundary Value Analysis + Equivalence Partitioning + Decision Table + Security/Integration tests).
    - Complete UML & System Design diagrams (especially the **Use Case Diagram**, Class, Sequence, State, ER, and Architecture diagrams).
    - Exhaustive **SRS** clearly separating **Functional Requirements** and **Non-Functional Requirements** with a traceability matrix at the end.
    - Automated **CI/CD pipeline** in GitHub Actions + **mandatory live cloud deployment**.
  - Assigned **2 Phase 2 branches per team member** (8 branches total across 4 rounds):
    - **Seif:** `feature/validators-and-health-api` & `docs/phase2-readme-and-deployment`
    - **Mustafa:** `feature/keyword-search-and-claims-stats` & `docs/uml-system-diagrams`
    - **Abdullah:** `test/unit-and-security-tests` & `docs/software-requirements-spec`
    - **Lujine:** `ci/cd-deployment-pipeline` & `docs/scrum-meeting-minutes`
- **Problems faced & how we discussed and solved them together:**
  1. **Text search only matched category names:** Typing an item name like `"Calculator"` or a campus location like `"Library"` in the navbar search returned 0 results because `search.js` only checked `item.category`. *Solution:* Mustafa expanded `public/js/search.js` to search across `name`, `category`, `description`, and `locationFound` (while keeping numeric ID lookup and category tabs working) and added a live system statistics bar on `claims.html` powered by `GET /api/stats`.
  2. **Unit-testing validation & Checking System rules without HTTP overhead:** Previously all validation lived inside Express route handlers in `server.js`. *Solution:* Seif extracted pure helper functions into `validators.js`, allowing Abdullah to write fast Chapter 8 unit tests (`tests/unit.test.js` — BVA on 0/1/100/101 char names, 5/6 char passwords, 40/41 char IDs, and all 4 Checking System decision rules) plus security/edge-case tests (`tests/security-and-edge.test.js` — SQL injection payloads, forged tokens, competing claims), bringing our suite to **42 passing tests**.
  3. **Cloud deployment compatibility with native `better-sqlite3` & ephemeral disks:** Free cloud containers reset local files on redeploy and need a compatible Node LTS version for prebuilt SQLite binaries. *Solution:* Lujine and Seif pinned `"engines": { "node": ">=20" }` in `package.json`, added `Dockerfile` (`node:22-bookworm-slim`) and `render.yaml` with `healthCheckPath: /api/health`, relied on automatic startup seeding so live instances always boot with sample items and all 4 role accounts ready to demo, and added the `Deploy live application` job to `.github/workflows/tests.yml`.

---

## Individual Scrum Logs in Repository
- [`docs/scrum/2026-11-30-sprint-planning.md`](scrum/2026-11-30-sprint-planning.md) — Phase 1 Sprints 1–3 Planning
- [`docs/scrum/2026-12-04-sprint-4-planning.md`](scrum/2026-12-04-sprint-4-planning.md) — Sprint 4 Accounts, Claims & Pickup Emails Planning
- [`docs/scrum/2026-12-18-phase2-sprint-planning-and-review.md`](scrum/2026-12-18-phase2-sprint-planning-and-review.md) — Phase 2 (Sprint 5) Planning, Testing, Modeling & Deployment Review
