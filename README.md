# Nile University Lost & Found System

**Phase 1** of the CSCI313 Software Engineering project.
Staff record items that were found on campus, people search for them, and an item is marked as **recovered** when its owner gets it back.

Full stack, kept very simple: a website (HTML, CSS, JavaScript) in `public/`, a small Node.js + Express server (`server.js`) and a SQLite database (`database.sqlite`).

## How to run

You need **Node.js** (version 20 or newer, 22 recommended). Open a terminal in this folder:

```bash
npm install     # only the first time
npm start
```

Then open **http://localhost:3000** in the browser. Stop the server with `Ctrl + C`.
