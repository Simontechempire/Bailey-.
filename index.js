const fs = require("fs");
const path = require("path");
const express = require("express");
const { startBailey } = require("./bailey.js");
const config = require("./config.js");

global.commandCount = 0;
global.groupCount = 0;

// ===== COMMAND LOADER =====
const commands = new Map();
const commandsDir = path.join(__dirname, "commands");
if (fs.existsSync(commandsDir)) {
  for (const file of fs.readdirSync(commandsDir).filter(f => f.endsWith(".js"))) {
    try {
      const cmd = require(path.join(commandsDir, file));
      if (cmd.name) {
        commands.set(cmd.name, cmd);
        if (cmd.aliases) for (const a of cmd.aliases) commands.set(a, cmd);
      }
    } catch (e) { console.log(`[CMD LOAD ERROR] ${file}:`, e.message); }
  }
}
global.commandCount = new Set([...commands.values()]).size;
console.log(`📦 Loaded ${global.commandCount} commands`);

function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }

// ===== MESSAGE HANDLER =====
async function onMessage(sock, m) {
  const from = m.key.remoteJid;
  if (!from) return;
  const isGroup = from.endsWith("@g.us");
  const sender = digits(m.key.participant || m.key.remoteJid);
  const text = m.message?.conversation || m.message?.extendedTextMessage?.text || m.message?.imageMessage?.caption || m.message?.videoMessage?.caption || "";
  if (!text.startsWith(config.prefix)) return;

  const args = text.slice(config.prefix.length).trim().split(/\s+/);
  const cmdName = args.shift()?.toLowerCase();
  const cmd = commands.get(cmdName);
  if (!cmd) return;

  const isOwner = config.mainOwner.includes(sender);
  const reply = (t) => sock.sendMessage(from, { text: t }, { quoted: m });

  try {
    await cmd.execute({
      sock, m, from, sender, args, text,
      number: sock.user?.id?.split(":")[0] || "",
      isOwner, config, reply,
      isGroup
    });
  } catch (e) { console.log(`[CMD ERROR ${cmdName}]`, e.message); }
}

// ===== DASHBOARD =====
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (req, res) => {
  res.json({
    connected: !!global.sock?.user,
    number: global.sock?.user?.id?.split(":")[0] || null,
    uptime: Math.floor(process.uptime() / 60) + " min",
    commands: global.commandCount || 0,
    groups: global.groupCount || 0
  });
});

app.post("/api/pair", async (req, res) => {
  try {
    const { number } = req.body;
    if (!number) return res.json({ error: "Number required" });
    const code = await global.sock.requestPairingCode(number.replace(/\D/g, ""));
    global.lastPairCode = code;
    res.json({ code });
  } catch (e) { res.json({ error: e.message }); }
});

app.get("/api/qr", (req, res) => {
  res.json({ qr: global.lastQR || null });
});

app.listen(config.port, () => console.log(`🌐 Dashboard: http://localhost:${config.port}`}));

// ===== START BOT =====
startBailey(onMessage);
console.log("🚀 Starting BLOOD POISON...");
console.log("📱 To link: open dashboard OR run: node index.js --pair");
