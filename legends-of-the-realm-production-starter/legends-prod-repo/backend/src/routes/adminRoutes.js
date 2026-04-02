const express = require("express");
const queries = require("../db/queries");
const { rowToPlayerState, savePlayer } = require("../services/playerService");
const { logAudit } = require("../utils/audit");
const router = express.Router();

function requireAdmin(req, res, next) {
  const row = queries.getCharacterByAccountId.get(req.accountId);
  if (!row || row.role !== "admin") return res.status(403).json({ error: "Forbidden" });
  req.admin = rowToPlayerState(row); next();
}
function requireModOrAdmin(req, res, next) {
  const row = queries.getCharacterByAccountId.get(req.accountId);
  if (!row || !["moderator","admin"].includes(row.role)) return res.status(403).json({ error: "Forbidden" });
  req.actor = rowToPlayerState(row); next();
}

router.get("/reports", requireModOrAdmin, (_req, res) => res.json({ reports: queries.recentReports.all() }));
router.get("/rejected-names", requireModOrAdmin, (_req, res) => res.json({ rejectedNames: queries.recentRejectedNames.all() }));
router.get("/audit", requireAdmin, (_req, res) => res.json({ audit: queries.recentAudit.all() }));

router.post("/ban", requireAdmin, (req, res) => {
  const row = queries.getCharacterById.get(Number(req.body?.targetCharacterId));
  const reason = String(req.body?.reason || "").trim().slice(0,200);
  if (!row || !reason) return res.status(400).json({ error: "targetCharacterId and reason are required." });
  const target = rowToPlayerState(row);
  target.isBanned = true; target.banReason = reason; savePlayer(target);
  queries.deleteRefreshTokensByAccount.run(target.accountId);
  logAudit(req.admin, "ban_character", { targetCharacterId: target.characterId, reason });
  res.json({ ok: true });
});

router.post("/unban", requireAdmin, (req, res) => {
  const row = queries.getCharacterById.get(Number(req.body?.targetCharacterId));
  if (!row) return res.status(400).json({ error: "targetCharacterId is required." });
  const target = rowToPlayerState(row);
  target.isBanned = false; target.banReason = null; savePlayer(target);
  logAudit(req.admin, "unban_character", { targetCharacterId: target.characterId });
  res.json({ ok: true });
});

router.post("/grant-role", requireAdmin, (req, res) => {
  const role = req.body?.role;
  const row = queries.getCharacterById.get(Number(req.body?.targetCharacterId));
  if (!row || !["player","moderator","admin"].includes(role)) return res.status(400).json({ error: "Invalid request." });
  const target = rowToPlayerState(row);
  target.role = role; savePlayer(target);
  logAudit(req.admin, "grant_role", { targetCharacterId: target.characterId, role });
  res.json({ ok: true });
});

router.post("/revoke-sessions", requireAdmin, (req, res) => {
  const row = queries.getCharacterById.get(Number(req.body?.targetCharacterId));
  if (!row) return res.status(400).json({ error: "targetCharacterId is required." });
  const target = rowToPlayerState(row);
  queries.deleteRefreshTokensByAccount.run(target.accountId);
  logAudit(req.admin, "revoke_sessions", { targetCharacterId: target.characterId });
  res.json({ ok: true });
});

module.exports = router;
