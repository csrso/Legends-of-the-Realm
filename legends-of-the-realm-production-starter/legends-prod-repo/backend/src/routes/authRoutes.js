const express = require("express");
const { authLimiter } = require("../middleware/authLimiter");
const queries = require("../db/queries");
const { hashPassword, verifyPassword } = require("../auth/passwords");
const { issueSession, rotateRefresh, revokeRefresh } = require("../auth/sessionService");
const { isValidCharacterName } = require("../utils/names");

const router = express.Router();
const starterQuests = [
  { key: "first_steps", name: "First Steps", description: "Win your first battle in the wilds.", reward: { name: "Scout Vest", slot: "body", rarity: "common", requirements: { level: 4, guard: 3 }, stats: { guard: 1 } }, completed: false },
  { key: "village_help", name: "Village Help", description: "Gather supplies for the village forge.", reward: { name: "Militia Blade", slot: "weapon", rarity: "rare", requirements: { level: 8, power: 6 }, stats: { power: 2 } }, completed: false }
];

router.post("/register", authLimiter, async (req, res) => {
  const { email, password, characterName } = req.body || {};
  if (!email || !password || !characterName) return res.status(400).json({ error: "Email, password, and character name are required." });
  if (!isValidCharacterName(characterName)) return res.status(400).json({ error: "Character name is not allowed." });
  if (password.length < 10) return res.status(400).json({ error: "Password must be at least 10 characters." });
  if (queries.getAccountByEmail.get(email.trim().toLowerCase())) return res.status(409).json({ error: "Email already in use." });
  if (queries.getCharacterByName.get(characterName.trim())) return res.status(409).json({ error: "Character name already taken." });
  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();
  const insert = queries.insertAccount.run(email.trim().toLowerCase(), passwordHash, now);
  queries.insertCharacter.run(insert.lastInsertRowid, characterName.trim(), JSON.stringify(starterQuests), now, now);
  issueSession(res, insert.lastInsertRowid);
  res.json({ ok: true });
});

router.post("/login", authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  const account = queries.getAccountByEmail.get(String(email || "").trim().toLowerCase());
  if (!account) return res.status(401).json({ error: "Invalid email or password." });
  const ok = await verifyPassword(String(password || ""), account.password_hash);
  if (!ok) return res.status(401).json({ error: "Invalid email or password." });
  issueSession(res, account.id);
  res.json({ ok: true });
});

router.post("/refresh", (req, res) => {
  try { rotateRefresh(req, res); res.json({ ok: true }); }
  catch { res.status(401).json({ error: "Refresh failed." }); }
});

router.post("/socket-token", (req, res) => {
  try {
    const accessToken = rotateRefresh(req, res);
    res.json({ accessToken });
  } catch {
    res.status(401).json({ error: "Unauthorized." });
  }
});

router.post("/logout", (req, res) => { revokeRefresh(req, res); res.json({ ok: true }); });

module.exports = router;
