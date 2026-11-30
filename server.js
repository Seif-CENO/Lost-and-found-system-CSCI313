// server.js - a very small web server.
//   1. It shows the website: every file in the "public" folder.
//   2. (next commits) It answers the requests of the website (the REST API) using the SQLite database.
//
// Start it with:  npm start      then open  http://localhost:3000

const path = require('path');
const express = require('express');

const app = express();

// ======================= the website =======================

app.use(express.json()); // lets us read the JSON that the website sends
app.use(express.static(path.join(__dirname, 'public'))); // shows the pages, styles and scripts

// ======================= start =======================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Lost & Found is running: open http://localhost:' + PORT));
