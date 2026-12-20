# Scrum meeting - 2026-12-18 - Phase 2 (Sprint 5) planning & sprint review

- **Type:** Sprint planning & Phase 2 engineering review
- **Sprint / milestone:** Phase 2 - Engineering, Agile & DevOps
- **Attendees:** Seif Allah, Lujine Ahmed, Abdullah Ayman, Mustafa Afifi
- **Where:** Nile University Campus (after CSCI313 lab) & Discord follow-up
- **Notes written by:** Lujine Ahmed

## What was completed before this sprint (Sprint 4 review)

- Role-based accounts (`admin`, `student`, `doctor`, `staff`) with salted `scrypt` password hashing and SQLite sessions.
- Login (`login.html`), Sign Up (`register.html`), role-aware navigation bar, and private `ownerUniversityId` + `requireNationalId` fields on items.
- Per-item Claim Form (`claim-item.html`), Automatic Checking System ID comparison, Admin Claims Review (`claims.html`), Registrar Office pickup emails, and My Claims & Emails inbox (`my-claims.html`) with 24 passing API tests.

## Phase 2 sprint goal

Complete all Phase 2 deliverables: extract pure testable validation/Checking System logic (`validators.js`), upgrade search to match item name/location/description and show live admin stats, expand the automated test suite to 42 tests (Chapter 8 Unit, BVA, EP, Decision Table, Integration & Security tests), write the complete SRS (`docs/SRS.md`) and UML/Use Case diagrams (`docs/diagrams.md`), consolidate Scrum meeting minutes (`docs/SCRUM-MEETING-MINUTES.md`), and configure automated GitHub Actions CI/CD deployment to a live cloud URL.

## Work split (2 branches per member = 8 PRs)

| Member | Phase 2 branches |
| --- | --- |
| Seif Allah (`@Seif-CENO`) | `feature/validators-and-health-api` (`validators.js`, `GET /api/health`, `GET /api/stats`); `docs/phase2-readme-and-deployment` (`README.md` with live URL, `docs/DEPLOYMENT.md`) |
| Mustafa Afifi (`@Mustafa-Ahmed578`) | `feature/keyword-search-and-claims-stats` (multi-field keyword/location search + Admin stats bar); `docs/uml-system-diagrams` (Use Case, Class, Sequence, State, ER & Architecture diagrams) |
| Abdullah Ayman (`@abdullahayman000`) | `test/unit-and-security-tests` (`tests/unit.test.js` + `tests/security-and-edge.test.js`, 42 total tests); `docs/software-requirements-spec` (`docs/SRS.md` with FRs, NFRs & Traceability Matrix) |
| Lujine Ahmed (`@LujiEsmat`) | `ci/cd-deployment-pipeline` (`.github/workflows/tests.yml` CI/CD + `render.yaml` + `Dockerfile`); `docs/scrum-meeting-minutes` (`docs/SCRUM-MEETING-MINUTES.md`, Scrum logs & `docs/milestones.md`) |

## Problems encountered & how we solved them together

1. **Keyword search usability:** Searching `"Calculator"` or `"Library"` previously returned 0 results because text search only checked `category`. Solved by matching `name`, `category`, `description`, and `locationFound` case-insensitively.
2. **Isolating pure logic for Chapter 8 unit tests:** Extracted `validators.js` from `server.js` so Boundary Value Analysis and Checking System Decision Table tests run in < 5 ms without spinning up HTTP ports.
3. **Zero-downtime CI/CD & cloud SQLite seeding:** Added `"engines": { "node": ">=20" }`, `Dockerfile` (`node:22-bookworm-slim`), `render.yaml`, `/api/health`, and a `deploy` job in GitHub Actions that triggers production deployment after `Build and test` succeeds on `main`.

## Action items

| Action | Owner | Due |
| --- | --- | --- |
| Merge Round 1 (`validators.js`, `/api/health`, `/api/stats`, keyword search & claims stats bar) | Seif, Mustafa | 2026-12-19 |
| Merge Round 2 (42-test suite & CI/CD deployment pipeline) | Abdullah, Lujine | 2026-12-19 |
| Merge Round 3 (SRS, UML diagrams & consolidated Scrum minutes) | Abdullah, Mustafa, Lujine | 2026-12-20 |
| Deploy live cloud service, verify `/api/health`, and merge Round 4 (`README.md` live link) | Seif (verified by all) | 2026-12-20 |
