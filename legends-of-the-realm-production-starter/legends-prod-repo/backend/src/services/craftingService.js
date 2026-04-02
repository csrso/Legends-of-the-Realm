const craftRecipes = {
  bronze_blade: { name: "Bronze Blade", slot: "weapon", rarity: "common", requirements: { level: 5, power: 5, forging: 5 }, stats: { power: 2 } },
  steel_guardplate: { name: "Steel Guardplate", slot: "body", rarity: "rare", requirements: { level: 12, guard: 10, forging: 12 }, stats: { guard: 3 } },
  runed_edge: { name: "Runed Edge", slot: "weapon", rarity: "epic", requirements: { level: 25, power: 20, forging: 25 }, stats: { power: 5 } }
};
function getRecipe(key) { return craftRecipes[key] || null; }
module.exports = { craftRecipes, getRecipe };
