const { startBailey } = require("./bailey.js");

async function onMessage(sock, m) {
  const from = m.key.remoteJid;
  const text = m.message?.conversation || m.message?.extendedTextMessage?.text || "";
  if (!text) return;
  console.log(`[${from}] ${text}`);
  // In index.js - top
const express = require("express");
const path = require("path");
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (req, res) => {
  res.json({
    connected: !!global.sock?.user,
    number: global.sock?.user?.id?.split(":")[0] || null,
    uptime: process.uptime() ? Math.floor(process.uptime()/60) + " min" : "0 min",
    commands: global.commandCount || 0,
    groups: global.groupCount || 0
  });
});

app.post("/api/pair", async (req, res) => {
  try {
    const { number } = req.body;
    const code = await global.sock.requestPairingCode(number.replace(/\D/g, ""));
    res.json({ code });
  } catch (e) { res.json({ error: e.message }); }
});

app.get("/api/qr", (req, res) => {
  res.json({ qr: global.lastQR || null });
});

app.listen(3000, () => console.log("🌐 Dashboard: http://localhost:3000"));

  // Your command loader goes here
  // Example: if text === ".ping" -> reply pong
}

startBailey(onMessage);
console.log("🚀 Starting BLOOD POISON...");
