const queries = require("../db/queries");
const { verifyAccessToken } = require("./tokens");
function socketAuth(socket, next) {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Missing token"));
    const payload = verifyAccessToken(token);
    const row = queries.getCharacterByAccountId.get(payload.accountId);
    if (!row || row.is_banned) return next(new Error("Unauthorized"));
    socket.accountId = payload.accountId;
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
}
module.exports = { socketAuth };
