# Nile University Lost & Found System

[![Tests](https://github.com/Seif-CENO/Lost-and-found-system-CSCI313/actions/workflows/tests.yml/badge.svg)](https://github.com/Seif-CENO/Lost-and-found-system-CSCI313/actions/workflows/tests.yml)

**Phase 1** of the CSCI313 Software Engineering project.
Staff record items that were found on campus, people search for them, and an item is marked as **recovered** when its owner gets it back.

Full stack, kept very simple:

```
Browser (HTML, CSS, JavaScript)  -->  Express server (server.js)  -->  SQLite database (database.sqlite)
          public/                          Node.js                          one file
```

## Features

| # | Feature | Page | API endpoint |
| --- | --- | --- | --- |
| 1 | **Add a lost item** (name, category, description, location found). The ID, the time and the status "Available" are added automatically. | `add-item.html` | `POST /api/items` |
| 2 | **Mark as recovered.** The item is not deleted: only its status changes and the time is saved. | home page, details page | `PATCH /api/items/:id/recover` |
| 3 | **Undo a recovery**: an Undo button right after recovering, a Recovered page and a Restore button. | `recovered.html` | `PATCH /api/items/:id/restore` |
| 4 | **Search** by Item ID or category (search bar, dropdown, category tabs) and an **item details page**. | `search.html`, `item.html?id=3` | `GET /api/items`, `GET /api/items/:id` |
| 5 | **Edit an item** that was entered incorrectly. | `edit-item.html?id=3` | `PUT /api/items/:id` |

The **Active Lost Items counter** at the top of the home page goes up when an item is added or restored, and down when an item is marked as recovered.

## How to run

You need **Node.js** (version 20 or newer, 22 recommended). Open a terminal in this folder:

```bash
npm install     # only the first time
npm start
```

Then open **http://localhost:3000** in the browser. Stop the server with `Ctrl + C`.

To start a demo from the sample items again: press **F12**, open the **Console**, type `resetData()` and press Enter.

## Folders and files

```
public/             the website: the pages (.html), css/, js/ and images/nu-logo.png
server.js           the Express server: it shows public/ and answers the API requests
package.json        the project and its two libraries (express, better-sqlite3)
database.sqlite     the SQLite database (not committed to Git: the server creates it with the sample items if it is missing)
tests/api.test.js   basic tests of the REST API
.github/            the GitHub Actions workflow (build and test) and the pull request template
```

The logo is `public/images/nu-logo.png`: replace that file to use another logo. If it is missing, a simple "NU" box is shown.

## Tests and GitHub Actions

```bash
npm test
```

runs the basic API tests in `tests/api.test.js` (Node's built-in test runner, with a temporary database, so your data is never touched).

**GitHub Actions** (`.github/workflows/tests.yml`) runs automatically whenever code is pushed or a pull request is created: it installs the libraries, checks the JavaScript files for mistakes and runs `npm test`. The result is shown on every pull request.

## The REST API

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/items` | All items |
| GET | `/api/items/:id` | One item (404 if it does not exist) |
| POST | `/api/items` | Add an item: `name`, `category`, `locationFound`, `description` |
| PUT | `/api/items/:id` | Edit an item (same fields) |
| PATCH | `/api/items/:id/recover` | Mark as recovered |
| PATCH | `/api/items/:id/restore` | Undo a recovery |
| POST | `/api/reset` | Demo: load the sample items again |

Errors come back as `{ "error": "message" }` with status 400 (wrong data) or 404 (not found).

## Project management (Agile)

- **Backlog and board:** the GitHub Project of this repository (Projects tab): every task is an issue with an assignee, a priority, an estimate, a start date, a target date and a status (Todo, In Progress, Done).
- **Milestones:** Issues tab -> Milestones. They are also described in [`docs/milestones.md`](docs/milestones.md).
- **Scrum meeting notes:** [`docs/scrum/`](docs/scrum/).
- **Branches:** `main` is always working. Every feature, bug fix or improvement is done on its own branch (`feature/...`, `bugfix/...`, `improvement/...`, `test/...`, `docs/...`, `ci/...`), opened as a pull request that says `Closes #N`, reviewed by a teammate, checked by GitHub Actions and merged with a merge commit.

## Team

| Member | Main work | GitHub username |
| --- | --- | --- |
| Seif Allah | Project setup, Express server and database, basic API tests, README, GitHub Project and milestones | [@Seif-CENO](https://github.com/Seif-CENO) |
| Lujine Ahmed | GitHub Actions workflow, layout and theme, home page with the counter, counter label, Scrum notes | [@LujiEsmat](https://github.com/LujiEsmat) |
| Abdullah Ayman | Connecting the website to the server (`storage.js`), Add item, Edit item, name length limit | [abdullahayman000](https://github.com/abdullahayman000) |
| Mustafa Afifi | Mark as recovered, Undo recovery, Search (and its bug fix), item details page | [@Mustafa-Ahmed578](https://github.com/Mustafa-Ahmed578) |

## Upcoming plans:
- **Account system** where every user has his/her own account. Furthermore, every account will have a certain status whether an admin, student, doctor, ...etc.
          Each with differing features (e.g., an admin is able add a new lost item or undo a "marked as recovered" item).
- A **Login System** so every account has a password and an email bound to it to manage access to the lost/recovered items.
- A form for every item, so that users fill this form with the required credentials, then the form is submitted to either an admin or a **Checking System** such that
          the ID of the item is compared with the ID of the student.
- If a submitted form is checked and the item belongs to the user after passing the Checking System, an email will be sent to the user that the item is available for pickup
          in the registrar office and require the user to bring his own ID and (possibly) his national ID as well.

Course: CSCI313 Software Engineering, Nile University.
