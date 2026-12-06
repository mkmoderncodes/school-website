#!/usr/bin/env node
// Usage:
//   npm run admin -- create --email head@school.com --password 'secret123' [--name "Head Teacher"]
//   npm run admin -- set-password --email someone@school.com --password 'newsecret123'
//   npm run admin -- backup            (copies the database to server/data/backups/)
const fs = require("fs");
const path = require("path");
const config = require("./config");
const auth = require("./auth");
const { getDb } = require("./db");

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };

(async () => {
  if (cmd === "create") {
    const created = await auth.createAdmin({ email: opt("email"), password: opt("password"), name: opt("name") || config.ADMIN_NAME });
    console.log(created ? "Admin account created." : "Existing account promoted to admin and password updated.");
  } else if (cmd === "set-password") {
    await auth.setPassword(opt("email"), opt("password"));
    console.log("Password updated; the user was signed out everywhere.");
  } else if (cmd === "backup") {
    const dir = path.join(config.DATA_DIR, "backups");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `school-${new Date().toISOString().replace(/[:.]/g, "-")}.db`);
    getDb().exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    console.log(`Backup written to ${file}`);
  } else {
    console.log("Commands: create | set-password | backup   (see the comment at the top of server/admin-cli.js)");
    process.exit(1);
  }
})().catch((e) => { console.error("Error:", e.message); process.exit(1); });
