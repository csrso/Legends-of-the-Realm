function emitFullState(io, players, targetSocketId) {
  if (targetSocketId) {
    const p = players[targetSocketId];
    if (!p) return;
    io.to(targetSocketId).emit("state", { player: p, players });
    return;
  }
  Object.entries(players).forEach(([id, p]) => io.to(id).emit("state", { player: p, players }));
}
module.exports = { emitFullState };
