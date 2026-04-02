const queries = require("../db/queries");
function parseJson(value, fallback) { try { return JSON.parse(value); } catch { return fallback; } }
function rowToPlayerState(row) {
  return {
    id: String(row.id),
    accountId: row.account_id,
    characterId: row.id,
    role: row.role,
    name: row.name,
    gold: row.gold,
    level: row.level,
    x: row.x,
    y: row.y,
    isBanned: !!row.is_banned,
    banReason: row.ban_reason,
    stats: { power: { lvl: row.power_lvl }, guard: { lvl: row.guard_lvl }, forging: { lvl: row.forging_lvl } },
    inventory: parseJson(row.inventory_json, []),
    gear: parseJson(row.gear_json, {}),
    quests: parseJson(row.quests_json, [])
  };
}
function savePlayer(player) {
  queries.updateCharacter.run({
    id: player.characterId, role: player.role, name: player.name, gold: player.gold, level: player.level,
    x: player.x, y: player.y, is_banned: player.isBanned ? 1 : 0, ban_reason: player.banReason || null,
    power_lvl: player.stats.power.lvl, guard_lvl: player.stats.guard.lvl, forging_lvl: player.stats.forging.lvl,
    inventory_json: JSON.stringify(player.inventory), gear_json: JSON.stringify(player.gear),
    quests_json: JSON.stringify(player.quests), updated_at: new Date().toISOString()
  });
}
module.exports = { rowToPlayerState, savePlayer };
