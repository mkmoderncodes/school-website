const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const config = require("./config");
const { createSchema } = require("./schema");

let db;
function getDb() {
  if (db) return db;
  fs.mkdirSync(config.DATA_DIR, { recursive: true });
  db = new DatabaseSync(process.env.DB_FILE || path.join(config.DATA_DIR, "school.db"));
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA busy_timeout = 5000");
  createSchema(db);
  return db;
}
function closeDb() {
  if (db) db.close();
  db = null;
}
// Run fn inside a transaction (rolls back if it throws).
function tx(fn) {
  const d = getDb();
  d.exec("BEGIN");
  try {
    const r = fn(d);
    d.exec("COMMIT");
    return r;
  } catch (e) {
    try { d.exec("ROLLBACK"); } catch { /* already rolled back */ }
    throw e;
  }
}
module.exports = { getDb, closeDb, tx };
