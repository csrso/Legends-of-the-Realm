require("dotenv").config();
module.exports = {
  port: Number(process.env.PORT || 3001),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET || "change-this-jwt-secret",
  refreshSecret: process.env.REFRESH_SECRET || "change-this-refresh-secret",
  accessTokenMinutes: Number(process.env.ACCESS_TOKEN_MINUTES || 15),
  refreshTokenDays: Number(process.env.REFRESH_TOKEN_DAYS || 30),
  cookieSecure: String(process.env.COOKIE_SECURE || "false") === "true",
};
