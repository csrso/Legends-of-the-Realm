import { useEffect, useMemo, useRef, useState } from "react";
import io from "socket.io-client";
import { motion } from "framer-motion";
import { api, API_BASE } from "./lib/api";

const rarityColors = { common: "text-gray-500", rare: "text-blue-500", epic: "text-purple-500", mythic: "text-yellow-500 font-bold" };
const Button = ({ children, onClick, disabled=false }) => <button disabled={disabled} onClick={onClick} className="rounded-xl border px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">{children}</button>;
const Input = (props) => <input {...props} className="rounded-xl border px-3 py-2" />;
const Card = ({ children }) => <div className="rounded-2xl border bg-white shadow">{children}</div>;

function ItemTooltip({ item }) {
  if (!item) return null;
  return <div className="absolute left-0 top-full z-20 mt-1 w-56 rounded-xl border bg-white p-3 text-xs shadow-xl">
    <div className="font-bold">{item.name}</div>
    <div className="mt-1 text-gray-600">Rarity: {item.rarity || "common"}</div>
    {item.slot ? <div className="text-gray-600">Slot: {item.slot}</div> : null}
    {item.stats ? <div className="mt-2"><div className="font-semibold">Bonuses</div>{Object.entries(item.stats).map(([k,v]) => <div key={k}>+{v} {k}</div>)}</div> : null}
    {item.requirements ? <div className="mt-2"><div className="font-semibold">Requirements</div><div>Level: {item.requirements.level || 0}</div><div>Power: {item.requirements.power || 0}</div><div>Guard: {item.requirements.guard || 0}</div><div>Forging: {item.requirements.forging || 0}</div></div> : null}
  </div>;
}

export default function Game() {
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ email: "", password: "", characterName: "" });
  const [authError, setAuthError] = useState("");
  const [player, setPlayer] = useState(null);
  const [players, setPlayers] = useState({});
  const [log, setLog] = useState([]);
  const [damage, setDamage] = useState(null);
  const [hoveredItem, setHoveredItem] = useState(null);
  const socketRef = useRef(null);

  async function connectSocket() {
    const { accessToken } = await api("/api/auth/socket-token", { method: "POST" });
    const socket = io(API_BASE, { auth: { token: accessToken }, transports: ["websocket"] });
    socket.on("state", (data) => { setPlayer(data.player); setPlayers(data.players || {}); });
    socket.on("damage", (value) => { setDamage(value); window.setTimeout(() => setDamage(null), 800); });
    socket.on("log", (msg) => setLog((prev) => [msg, ...prev].slice(0, 100)));
    socket.on("forceLogout", async () => { await logout(); });
    socketRef.current = socket;
  }

  useEffect(() => { (async () => { try { await api("/api/auth/refresh", { method: "POST" }); await connectSocket(); } catch {} })(); return () => socketRef.current?.disconnect(); }, []);

  async function submitAuth() {
    setAuthError("");
    try {
      await api(authMode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify(authMode === "register" ? authForm : { email: authForm.email, password: authForm.password }),
      });
      await connectSocket();
    } catch (e) { setAuthError(e.message); }
  }

  async function logout() {
    try { await api("/api/auth/logout", { method: "POST" }); } catch {}
    socketRef.current?.disconnect();
    socketRef.current = null;
    setPlayer(null); setPlayers({}); setLog([]);
  }

  const emit = (event, payload) => socketRef.current?.emit(event, payload);
  const others = useMemo(() => !player ? [] : Object.entries(players).filter(([id]) => id !== player.id), [players, player]);

  if (!player) {
    return <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
      <Card><div className="p-6 grid gap-4 w-[28rem]">
        <h1 className="text-3xl font-bold">Legends of the Realm</h1>
        <div className="flex gap-2">
          <Button onClick={() => setAuthMode("login")}>Login</Button>
          <Button onClick={() => setAuthMode("register")}>Register</Button>
        </div>
        <Input placeholder="Email" value={authForm.email} onChange={(e)=>setAuthForm((f)=>({...f,email:e.target.value}))}/>
        <Input type="password" placeholder="Password" value={authForm.password} onChange={(e)=>setAuthForm((f)=>({...f,password:e.target.value}))}/>
        {authMode === "register" ? <Input placeholder="Character Name" value={authForm.characterName} onChange={(e)=>setAuthForm((f)=>({...f,characterName:e.target.value}))}/> : null}
        {authError ? <p className="text-sm text-red-600">{authError}</p> : null}
        <Button onClick={submitAuth}>{authMode === "register" ? "Create Account" : "Sign In"}</Button>
      </div></Card>
    </div>;
  }

  return <div className="p-6 grid gap-6">
    <motion.h1 className="text-4xl font-bold" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Legends of the Realm</motion.h1>
    <Card><div className="p-4 flex flex-wrap items-center justify-between gap-3">
      <p>👤 {player.name}</p><p>💰 {player.gold}</p><p>⭐ {player.level}</p>
      <p>⚔️ Power {player.stats.power.lvl}</p><p>🛡️ Guard {player.stats.guard.lvl}</p><p>🔨 Forging {player.stats.forging.lvl}</p>
      <Button onClick={() => emit("fight")}>Fight</Button><Button onClick={logout}>Logout</Button>
    </div></Card>

    <Card><div className="p-4">
      <div className="grid grid-cols-10 gap-1">{[...Array(100)].map((_, i) => {
        const x = i % 10, y = Math.floor(i / 10);
        const isMe = player.x === x && player.y === y;
        const other = Object.values(players).some((p) => p.x === x && p.y === y && p.id !== player.id);
        return <div key={i} className={`h-6 w-6 rounded-sm ${isMe ? "bg-blue-500" : other ? "bg-green-500" : "bg-slate-200"}`}/>;
      })}</div>
      <div className="mt-3 flex gap-2">
        <Button onClick={() => emit("move", { dx: 0, dy: -1 })}>↑</Button>
        <Button onClick={() => emit("move", { dx: 0, dy: 1 })}>↓</Button>
        <Button onClick={() => emit("move", { dx: -1, dy: 0 })}>←</Button>
        <Button onClick={() => emit("move", { dx: 1, dy: 0 })}>→</Button>
      </div>
    </div></Card>

    {damage ? <motion.div className="text-red-500 text-xl" initial={{ y: 0, opacity: 1 }} animate={{ y: -20, opacity: 0 }}>-{damage}</motion.div> : null}

    <Card><div className="p-4"><h2 className="mb-2 font-bold">Players</h2><div className="grid gap-2">
      {others.map(([id, p]) => <div key={id} className="flex items-center justify-between rounded bg-slate-100 p-2 text-sm">
        <span>{p.name}</span>
        <Button onClick={() => { const reason = prompt(`Report ${p.name} for what?`); if (reason) emit("player:report", { targetId: id, reason }); }}>Report</Button>
      </div>)}
    </div></div></Card>

    <Card><div className="p-4"><h2 className="mb-2 font-bold">Crafting Bench</h2><div className="grid gap-2 text-sm">
      {[
        ["bronze_blade", "Bronze Blade — Req Lv 5, Power 5, Forging 5"],
        ["steel_guardplate", "Steel Guardplate — Req Lv 12, Guard 10, Forging 12"],
        ["runed_edge", "Runed Edge — Req Lv 25, Power 20, Forging 25"],
      ].map(([key, label]) => <div key={key} className="flex items-center justify-between rounded bg-slate-100 p-2"><span>{label}</span><Button onClick={() => emit("craft", key)}>Craft</Button></div>)}
    </div></div></Card>

    <Card><div className="p-4"><h2 className="mb-2 font-bold">Inventory</h2><div className="grid grid-cols-3 gap-2">
      {player.inventory.map((item, i) => <motion.div key={`${item.name}-${i}`} whileHover={{ scale: 1.03 }} className={`relative rounded bg-slate-100 p-2 ${rarityColors[item.rarity] || ""}`} onMouseEnter={() => setHoveredItem({ key: `inv-${i}`, item })} onMouseLeave={() => setHoveredItem(null)}>
        <div className="font-semibold">{item.name}</div>
        {item.requirements ? <div className="text-[10px] text-slate-600">Req Lv {item.requirements.level || 0} / P {item.requirements.power || 0} / G {item.requirements.guard || 0}</div> : null}
        <div className="mt-2">{item.slot ? <Button onClick={() => emit("equip", item.name)}>Equip</Button> : null}</div>
        {hoveredItem?.key === `inv-${i}` ? <ItemTooltip item={item} /> : null}
      </motion.div>)}
    </div></div></Card>

    <Card><div className="p-4"><h2 className="mb-2 font-bold">Quests</h2><div className="grid gap-2">
      {(player.quests || []).map((quest) => <div key={quest.key} className="rounded bg-slate-100 p-2 text-sm">
        <div className="font-semibold">{quest.name}</div><div>{quest.description}</div><div className="text-xs text-slate-600">Reward: {quest.reward.name}</div>
        {!quest.completed ? <Button onClick={() => emit("quest:complete", quest.key)}>Complete</Button> : <span>Completed</span>}
      </div>)}
    </div></div></Card>

    <Card><div className="h-40 overflow-y-auto p-4">{log.map((entry, i) => <p key={i}>{entry}</p>)}</div></Card>
  </div>;
}
