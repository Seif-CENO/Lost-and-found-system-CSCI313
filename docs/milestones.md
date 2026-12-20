# Milestones

Each milestone is also created on GitHub (Issues tab -> Milestones) and every issue belongs to one of them.
Update the **Status** column when a milestone is finished.

| Milestone | Goal | Issues (features) | Due date | Status |
| --- | --- | --- | --- | --- |
| Sprint 1 - Setup & Server | The project runs: package.json, GitHub Actions, Express server + SQLite, layout and theme, API client | Project setup, GitHub Actions workflow, Express server and database, Layout and theme, API client | 2026-12-01 | Done |
| Sprint 2 - Core Features | Every core feature works in the browser | Home page with counter, Add item, Mark as recovered, Search, Edit item, Undo recovery, Item details page | 2026-12-01 | Done |
| Sprint 3 - Quality & Docs | Bugs fixed, limits added, tests, documentation | Name length limit, Basic API tests, Search bug fix, Counter label, Final README, Agile docs | 2026-12-02 | Done |
| Sprint 4 - Accounts, Claims & Pickup Emails | User accounts with roles (admin, student, doctor, staff), login/sign-up, claim form, Checking System vs Admin review, Registrar pickup emails | Auth & accounts API, Login & register pages, Role-based navbar & home UI, Owner ID & National ID fields, Claims + Checking System + email API, Claim form & Admin review board, My Claims & email inbox, Auth & claims API tests + README | 2026-12-06 | Done |
| Phase 2 - Engineering, Agile & DevOps | Pure validators & health/stats API, multi-field search & admin stats bar, 42-test suite (unit, BVA, integration, security), UML & Use Case diagrams, SRS specification, consolidated Scrum minutes, GitHub Actions CI/CD & live cloud deployment | Validators & health/stats API, Keyword search & claims stats UI, Unit & security test suites, CI/CD deployment pipeline, Software Requirements Specification (SRS), UML & Use Case diagrams, Consolidated Scrum meeting minutes, Final README & live deployment guide | 2026-12-20 | Done |

## Definition of Done (used for every issue)

- The code is on its own branch, never committed directly to `main`.
- A pull request links the issue with `Closes #N`.
- GitHub Actions is green (the code installs, the syntax check passes, the tests pass).
- A teammate reviewed and approved the pull request.
- The pull request is merged with a merge commit and the branch is deleted.
- The issue is closed and its card is in the **Done** column of the Project board.
