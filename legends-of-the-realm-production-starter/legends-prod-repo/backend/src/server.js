const express = require("express");
const http = require("http");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { Server } = require("socket.io");

const env = require("./config/env");
require("./db/schema");
const queries = require("./db/queries");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const healthRoutes = require("./routes/healthRoutes");
const { socketAuth } = require("./auth/socketAuth");
const { rowToPlayerState } = require("./services/playerService");
const { emitFullState } = require("./sockets/emitState");
const { registerSocketHandlers } = require("./sockets/registerSocketHandlers");
const { verifyRefreshToken } = require("./auth/tokens");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: env.clientOrigin, credentials: true } });
const players = {};

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

app.use("/api/auth", authRoutes);

app.use("/api/admin", (req, res, next) => {
  try {
    const token = req.cookies.lotr_refresh;
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    const payload = verifyRefreshToken(token);
    req.accountId = payload.accountId;
    next();
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
}, adminRoutes);

app.use("/api", healthRoutes);

io.use(socketAuth);
io.on("connection", (socket) => {
  const row = queries.getCharacterByAccountId.get(socket.accountId);
  if (!row || row.is_banned) {
    socket.emit("forceLogout", "Your account is banned.");
    socket.disconnect();
    return;
  }
  const player = rowToPlayerState(row);
  players[socket.id] = player;
  emitFullState(io, players);
  registerSocketHandlers(io, socket, players);
  socket.on("disconnect", () => {
    delete players[socket.id];
    emitFullState(io, players);
  });
});

server.listen(env.port, () => {
  console.log(`Legends of the Realm server running on port ${env.port}`);
});
