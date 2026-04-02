const db = require("./sqlite");
module.exports = {
  insertAccount: db.prepare("INSERT INTO accounts (email, password_hash, created_at) VALUES (?, ?, ?)"),
  insertCharacter: db.prepare(`INSERT INTO characters (
    account_id, role, name, gold, level, x, y, is_banned, ban_reason,
    power_lvl, guard_lvl, forging_lvl, inventory_json, gear_json, quests_json, created_at, updated_at
  ) VALUES (?, 'player', ?, 100, 1, 5, 5, 0, NULL, 1, 1, 1, '[]', '{}', ?, ?, ?)`),
  getAccountByEmail: db.prepare("SELECT * FROM accounts WHERE email = ?"),
  getCharacterByAccountId: db.prepare("SELECT * FROM characters WHERE account_id = ?"),
  getCharacterById: db.prepare("SELECT * FROM characters WHERE id = ?"),
  getCharacterByName: db.prepare("SELECT * FROM characters WHERE lower(name)=lower(?)"),
  updateCharacter: db.prepare(`UPDATE characters SET
    role=@role, name=@name, gold=@gold, level=@level, x=@x, y=@y, is_banned=@is_banned, ban_reason=@ban_reason,
    power_lvl=@power_lvl, guard_lvl=@guard_lvl, forging_lvl=@forging_lvl,
    inventory_json=@inventory_json, gear_json=@gear_json, quests_json=@quests_json, updated_at=@updated_at
    WHERE id=@id`),
  insertRefreshToken: db.prepare("INSERT INTO refresh_tokens (account_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)"),
  getRefreshTokenByHash: db.prepare("SELECT * FROM refresh_tokens WHERE token_hash = ?"),
  deleteRefreshTokenByHash: db.prepare("DELETE FROM refresh_tokens WHERE token_hash = ?"),
  deleteRefreshTokensByAccount: db.prepare("DELETE FROM refresh_tokens WHERE account_id = ?"),
  insertReport: db.prepare("INSERT INTO reports (reporter_character_id, target_character_id, reason, created_at) VALUES (?, ?, ?, ?)"),
  insertRejectedName: db.prepare("INSERT INTO rejected_names (socket_id, attempted_name, reason, created_at) VALUES (?, ?, ?, ?)"),
  insertAudit: db.prepare("INSERT INTO audit_log (character_id, event_type, details_json, created_at) VALUES (?, ?, ?, ?)"),
  recentReports: db.prepare(`SELECT r.created_at, reporter.name AS reporter_name, target.name AS target_name, r.reason
    FROM reports r
    JOIN characters reporter ON reporter.id=r.reporter_character_id
    JOIN characters target ON target.id=r.target_character_id
    ORDER BY r.id DESC LIMIT 10`),
  recentRejectedNames: db.prepare("SELECT attempted_name, reason, created_at FROM rejected_names ORDER BY id DESC LIMIT 10"),
  recentAudit: db.prepare("SELECT created_at, event_type, details_json FROM audit_log ORDER BY id DESC LIMIT 20"),
};
