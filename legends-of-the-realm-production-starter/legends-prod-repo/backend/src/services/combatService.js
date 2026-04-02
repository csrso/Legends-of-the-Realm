function randomItem() {
  const roll = Math.random();
  if (roll < 0.001) return { name: "Mythic Blade", rarity: "mythic", slot: "weapon", requirements: { level: 60, power: 55 }, stats: { power: 10 } };
  if (roll < 0.05) return { name: "Epic Armor", rarity: "epic", slot: "body", requirements: { level: 35, guard: 30 }, stats: { guard: 6 } };
  if (roll < 0.2) return { name: "Rare Sword", rarity: "rare", slot: "weapon", requirements: { level: 18, power: 14 }, stats: { power: 4 } };
  return { name: "Common Loot", rarity: "common" };
}
function resolveFight(player) {
  const damage = Math.floor(Math.random() * 20);
  const item = randomItem();
  player.inventory.push(item);
  player.gold += 10;
  if (Math.random() < 0.15) player.level += 1;
  if (Math.random() < 0.10) player.stats.power.lvl += 1;
  if (Math.random() < 0.08) player.stats.guard.lvl += 1;
  if (Math.random() < 0.05) player.stats.forging.lvl += 1;
  return { damage, item };
}
module.exports = { resolveFight };
