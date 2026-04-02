const queries = require("../db/queries");
const { createReport } = require("../services/reportService");
const { savePlayer } = require("../services/playerService");
const { canEquip } = require("../services/inventoryService");
const { resolveFight } = require("../services/combatService");
const { getRecipe } = require("../services/craftingService");
const { emitFullState } = require("./emitState");
const { createSocketRateLimiter } = require("../middleware/socketRateLimit");
const { isValidCharacterName } = require("../utils/names");
const { logAudit } = require("../utils/audit");
const { requireRole } = require("../middleware/requireRole");

const socketRateLimit = createSocketRateLimiter();
const failedNameAttempts = {};

function registerSocketHandlers(io, socket, players) {
  socket.on("player:report", ({ targetId, reason }) => {
    if (!socketRateLimit(socket, "player:report", 4, 10000)) return;
    const reporter = players[socket.id], target = players[targetId];
    if (!reporter || !target || typeof reason !== "string" || target.characterId === reporter.characterId) return;
    const trimmedReason = reason.trim().slice(0, 200);
    if (!trimmedReason) return;
    createReport(reporter, target, trimmedReason);
    logAudit(reporter, "report_player", { targetCharacterId: target.characterId, reason: trimmedReason });
    socket.emit("log", `Report submitted against ${target.name}.`);
  });

  socket.on("move", ({ dx, dy }) => {
    if (!socketRateLimit(socket, "move", 20, 1000)) return;
    const p = players[socket.id];
    if (!p || ![-1,0,1].includes(dx) || ![-1,0,1].includes(dy)) return;
    p.x = Math.max(0, Math.min(9, p.x + dx));
    p.y = Math.max(0, Math.min(9, p.y + dy));
    savePlayer(p); emitFullState(io, players);
  });

  socket.on("fight", () => {
    if (!socketRateLimit(socket, "fight", 5, 2000)) return;
    const p = players[socket.id]; if (!p) return;
    const { damage, item } = resolveFight(p);
    socket.emit("damage", damage);
    savePlayer(p); logAudit(p, "fight", { damage, loot: item.name }); emitFullState(io, players);
  });

  socket.on("craft", (recipeKey) => {
    if (!socketRateLimit(socket, "craft", 5, 2000)) return;
    const p = players[socket.id], recipe = getRecipe(recipeKey);
    if (!p || !recipe) return;
    if (!canEquip(p, { requirements: recipe.requirements })) return socket.emit("log", "You do not meet the crafting requirements for that item.");
    p.inventory.push({ ...recipe });
    savePlayer(p); logAudit(p, "craft", { recipeKey, itemName: recipe.name }); socket.emit("log", `You forged ${recipe.name}.`); emitFullState(io, players);
  });

  socket.on("equip", (itemName) => {
    if (!socketRateLimit(socket, "equip", 8, 2000)) return;
    const p = players[socket.id]; if (!p) return;
    const item = p.inventory.find((i) => i.name === itemName);
    if (!item || !item.slot) return;
    if (!canEquip(p, item)) return socket.emit("log", "You do not meet the level or skill requirements to equip that item.");
    p.gear[item.slot] = item;
    savePlayer(p); logAudit(p, "equip", { itemName }); socket.emit("log", `You equipped ${item.name}.`); emitFullState(io, players);
  });

  socket.on("quest:complete", (questKey) => {
    if (!socketRateLimit(socket, "quest:complete", 3, 5000)) return;
    const p = players[socket.id]; if (!p) return;
    const quest = p.quests.find((q) => q.key === questKey);
    if (!quest || quest.completed) return;
    quest.completed = true; p.inventory.push(quest.reward);
    savePlayer(p); logAudit(p, "quest_complete", { questKey, reward: quest.reward.name }); socket.emit("log", `Quest complete: ${quest.name}. Reward received: ${quest.reward.name}.`); emitFullState(io, players);
  });

  socket.on("mod:getReports", () => {
    const p = players[socket.id]; if (!requireRole(p, ["moderator","admin"])) return;
    queries.recentReports.all().forEach((entry) => socket.emit("log", `[Report] ${entry.reporter_name} -> ${entry.target_name}: ${entry.reason}`));
  });

  socket.on("mod:getRejectedNames", () => {
    const p = players[socket.id]; if (!requireRole(p, ["moderator","admin"])) return;
    queries.recentRejectedNames.all().forEach((entry) => socket.emit("log", `[Rejected] ${entry.attempted_name} (${entry.reason}) at ${entry.created_at}`));
  });

  socket.on("mod:forceRename", ({ targetId, nextName }) => {
    const actor = players[socket.id], target = players[targetId];
    if (!requireRole(actor, ["moderator","admin"]) || !target) return;
    if (!isValidCharacterName(nextName)) return socket.emit("log", "Forced rename failed: invalid target name.");
    const trimmed = nextName.trim(), taken = queries.getCharacterByName.get(trimmed);
    if (taken && taken.id !== target.characterId) return socket.emit("log", "Forced rename failed: name already taken.");
    const oldName = target.name; target.name = trimmed; savePlayer(target);
    logAudit(actor, "force_rename", { targetCharacterId: target.characterId, oldName, newName: trimmed });
    io.to(targetId).emit("log", `A moderator changed your name from ${oldName} to ${trimmed}.`);
    emitFullState(io, players);
  });

  socket.on("admin:ban", ({ targetId, reason }) => {
    const actor = players[socket.id], target = players[targetId];
    if (!requireRole(actor, ["admin"]) || !target) return;
    target.isBanned = true; target.banReason = String(reason || "").trim().slice(0, 200) || "Banned by admin";
    savePlayer(target); queries.deleteRefreshTokensByAccount.run(target.accountId);
    logAudit(actor, "ban_character", { targetCharacterId: target.characterId, reason: target.banReason });
    io.to(targetId).emit("forceLogout", "Your account was banned."); emitFullState(io, players);
  });

  socket.on("setName", (requestedName) => {
    const p = players[socket.id]; if (!p) return;
    const now = Date.now();
    const state = failedNameAttempts[socket.id] || { count: 0, muteUntil: 0, windowStartedAt: now };
    failedNameAttempts[socket.id] = state;
    if (state.muteUntil && now < state.muteUntil) return socket.emit("log", "Renaming is temporarily disabled due to repeated invalid attempts.");
    if (!isValidCharacterName(requestedName)) {
      if (now - state.windowStartedAt > 10 * 60 * 1000) { state.count = 0; state.windowStartedAt = now; }
      state.count += 1;
      queries.insertRejectedName.run(socket.id, String(requestedName || ""), "blocked_or_invalid", new Date().toISOString());
      if (state.count >= 5) state.muteUntil = now + 10 * 60 * 1000;
      return socket.emit("log", "That name is not allowed.");
    }
    const trimmed = requestedName.trim(), taken = queries.getCharacterByName.get(trimmed);
    if (taken && taken.id !== p.characterId) return socket.emit("log", "That name is already taken.");
    p.name = trimmed; savePlayer(p); logAudit(p, "rename", { newName: trimmed }); emitFullState(io, players);
  });
}
module.exports = { registerSocketHandlers };
