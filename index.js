const { startBailey } = require("./bailey.js");

async function onMessage(sock, m) {
  const from = m.key.remoteJid;
  const text = m.message?.conversation || m.message?.extendedTextMessage?.text || "";
  if (!text) return;
  console.log(`[${from}] ${text}`);

  // Your command loader goes here
  // Example: if text === ".ping" -> reply pong
}

startBailey(onMessage);
console.log("🚀 Starting BLOOD POISON...");
