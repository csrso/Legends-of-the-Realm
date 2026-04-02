const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
function signAccessToken(accountId) { return jwt.sign({ accountId, kind: "access" }, env.jwtSecret, { expiresIn: `${env.accessTokenMinutes}m` }); }
function signRefreshToken(accountId) { return jwt.sign({ accountId, kind: "refresh" }, env.refreshSecret, { expiresIn: `${env.refreshTokenDays}d` }); }
function verifyAccessToken(token) { return jwt.verify(token, env.jwtSecret); }
function verifyRefreshToken(token) { return jwt.verify(token, env.refreshSecret); }
function hashToken(token) { return crypto.createHash("sha256").update(token).digest("hex"); }
module.exports = { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, hashToken };
