function canEquip(player, item) {
  if (!item || !item.requirements) return true;
  const req = item.requirements;
  if ((req.level || 0) > player.level) return false;
  if ((req.power || 0) > player.stats.power.lvl) return false;
  if ((req.guard || 0) > player.stats.guard.lvl) return false;
  if ((req.forging || 0) > player.stats.forging.lvl) return false;
  return true;
}
module.exports = { canEquip };
