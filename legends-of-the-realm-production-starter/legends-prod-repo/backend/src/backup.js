const fs = require("fs");
const path = require("path");
const src = path.join(process.cwd(), "realm.db");
const backupsDir = path.join(process.cwd(), "backups");
if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });
const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const dest = path.join(backupsDir, `realm-${timestamp}.db`);
fs.copyFileSync(src, dest);
console.log(`Backup created: ${dest}`);
