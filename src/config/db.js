const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname, '../../database');
// condition to mkdir if not exists
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
};
console.log('Database directory is ready.');

const db = new Database(path.join(dbDir, 'linkpocket.db'));

db.pragma('foreign_keys = ON');


module.exports = db;