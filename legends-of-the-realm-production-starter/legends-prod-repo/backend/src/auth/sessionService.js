const env = require("../config/env");
const queries = require("../db/queries");
const { signAccessToken, signRefreshToken, verifyRefreshToken, hashToken } = require("./tokens");

function cookieOptions() { return { httpOnly: true, sameSite: "lax", secure: env.cookieSecure, path: "/" }; }
function setRefreshCookie(res, token) { res.cookie("lotr_refresh", token, { ...cookieOptions(), maxAge: env.refreshTokenDays * 24 * 60 * 60 * 1000 }); }
function clearRefreshCookie(res) { res.clearCookie("lotr_refresh", cookieOptions()); }

function issueSession(res, accountId) {
  const accessToken = signAccessToken(accountId);
  const refreshToken = signRefreshToken(accountId);
  const payload = verifyRefreshToken(refreshToken);
  queries.insertRefreshToken.run(accountId, hashToken(refreshToken), new Date(payload.exp * 1000).toISOString(), new Date().toISOString());
  setRefreshCookie(res, refreshToken);
  return accessToken;
}
function rotateRefresh(req, res) {
  const token = req.cookies.lotr_refresh;
  if (!token) throw new Error("Missing refresh token");
  const payload = verifyRefreshToken(token);
  const existing = queries.getRefreshTokenByHash.get(hashToken(token));
  if (!existing) throw new Error("Invalid refresh token");
  queries.deleteRefreshTokenByHash.run(hashToken(token));
  return issueSession(res, payload.accountId);
}
function revokeRefresh(req, res) {
  const token = req.cookies.lotr_refresh;
  if (token) queries.deleteRefreshTokenByHash.run(hashToken(token));
  clearRefreshCookie(res);
}
module.exports = { issueSession, rotateRefresh, revokeRefresh };
