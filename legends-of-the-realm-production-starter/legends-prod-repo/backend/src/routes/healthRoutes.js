const express = require("express");
const router = express.Router();
router.get("/health", (_req, res) => res.json({ ok: true, uptime: process.uptime() }));
module.exports = router;
