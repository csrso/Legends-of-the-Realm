const queries = require("../db/queries");
function logAudit(player, eventType, details) {
  queries.insertAudit.run(player?.characterId || null, eventType, JSON.stringify(details || {}), new Date().toISOString());
}
module.exports = { logAudit };
