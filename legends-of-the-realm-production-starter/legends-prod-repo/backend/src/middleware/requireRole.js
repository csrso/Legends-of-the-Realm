function requireRole(player, allowedRoles) { return !!player && allowedRoles.includes(player.role); }
module.exports = { requireRole };
