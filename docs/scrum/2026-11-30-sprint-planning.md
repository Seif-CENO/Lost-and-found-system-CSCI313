# Scrum meeting - 2026-11-30 - Phase 1 sprint planning

> EDIT THIS FILE so it says what your team really discussed (date, place, decisions). It is a starting point, not a script.

- **Type:** Sprint planning
- **Sprint / milestone:** Sprint 1 - Setup & Server, Sprint 2 - Core Features, Sprint 3 - Quality & Docs
- **Attendees:** Seif Allah, Lujine Ahmed, Abdullah Ayman, Mustafa Afifi
- **Where:**
- **Notes written by:** Lujine Ahmed

## Product goal for Phase 1

A working Nile University Lost & Found website: staff add found items, anyone searches them by Item ID or category,
an item is marked as recovered (and can be restored), and the home page shows a live Active Lost Items counter.

## Roles

| Role | Member |
| --- | --- |
| Product owner / GitHub Project and milestones | Seif Allah |
| Scrum master (meeting notes) | Lujine Ahmed |
| Developers | everybody |

## Work split (each line is a GitHub issue)

| Member | Issues |
| --- | --- |
| Seif Allah | Project setup, Express server and SQLite database, Basic API tests, Final README |
| Lujine Ahmed | GitHub Actions workflow, Layout and theme, Home page with counter, Counter label improvement, Agile docs |
| Abdullah Ayman | API client (storage.js), Add item, Edit item, Name length limit |
| Mustafa Afifi | Mark as recovered, Search, Undo recovery, Item details page, Search bug fix |

## Decisions

- Stack: HTML, CSS and JavaScript website + Node.js/Express server + SQLite database (one file, nothing to install).
- Branching: `main` is protected; one branch per issue; pull request + one review + green GitHub Actions before merging.
- Merge method: "Create a merge commit" (keeps every member's commits on `main`).

## Action items

| Action | Owner | Due |
| --- | --- | --- |
| Create labels, milestones and the Project board | Seif Allah | 2026-11-30 |
| Create your own issues and add them to the board | everybody | 2026-11-30 |
| Finish Sprint 1 | Seif, Lujine, Abdullah | 2026-12-01 |
| Finish Sprint 2 | Lujine, Abdullah, Mustafa | 2026-12-01 |
| Finish Sprint 3 | everybody | 2026-12-02 |
