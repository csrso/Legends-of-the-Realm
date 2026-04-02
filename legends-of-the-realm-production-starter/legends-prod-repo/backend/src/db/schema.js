const db = require("./sqlite");
db.exec(`
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS characters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'player',
  name TEXT UNIQUE NOT NULL,
  gold INTEGER NOT NULL DEFAULT 100,
  level INTEGER NOT NULL DEFAULT 1,
  x INTEGER NOT NULL DEFAULT 5,
  y INTEGER NOT NULL DEFAULT 5,
  is_banned INTEGER NOT NULL DEFAULT 0,
  ban_reason TEXT,
  power_lvl INTEGER NOT NULL DEFAULT 1,
  guard_lvl INTEGER NOT NULL DEFAULT 1,
  forging_lvl INTEGER NOT NULL DEFAULT 1,
  inventory_json TEXT NOT NULL DEFAULT '[]',
  gear_json TEXT NOT NULL DEFAULT '{}',
  quests_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_character_id INTEGER NOT NULL,
  target_character_id INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rejected_names (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  socket_id TEXT,
  attempted_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER,
  event_type TEXT NOT NULL,
  details_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`);
