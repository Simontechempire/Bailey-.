const pino = require("pino");
const qrcode = require("qrcode-terminal");
const readline = require("readline");
const {
  default: makeWASocket,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers
} = require("@whiskeysockets/baileys");
const { loadSession, hasSession, clearSession } = require("./session.js");

let sock = null;
let reconnectAttempts = 0;

function askQuestion(query) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(res => rl.question(query, ans => { rl.close(); res(ans); }));
}

async function startBailey(onMessage) {
  const { state, saveCreds } = await loadSession();
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    logger: pino({ level: "silent" }),
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "silent" }))
    },
    printQRInTerminal: false,
    browser: Browsers.macOS("Chrome"),
    markOnlineOnConnect: true,
    syncFullHistory: false,
    getMessage: async () => undefined
  });

  sock.ev.on("creds.update", saveCreds);

  // QR / PAIRING
  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr && !process.argv.includes("--pair")) {
      console.log("\n📱 Scan QR below:\n");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      console.log(`[BAILEY] Disconnected: ${code} - Reconnect: ${shouldReconnect}`);

      if (code === DisconnectReason.loggedOut) {
        console.log("❌ Logged out. Clearing session...");
        clearSession();
        console.log("Run again: npm start");
        process.exit(0);
      }

      if (shouldReconnect && reconnectAttempts < 10) {
        reconnectAttempts++;
        console.log(`🔄 Reconnecting... Attempt ${reconnectAttempts}/10`);
        setTimeout(() => startBailey(onMessage), 3000);
      }
    }

    if (connection === "open") {
      reconnectAttempts = 0;
      console.log("✅ BLOOD POISON CONNECTED");
      console.log(`📱 Number: ${sock.user?.id?.split(":")[0]}`);
      console.log(`📛 Name: ${sock.user?.name || "BLOOD POISON"}`);
    }
  });

  // PAIRING CODE MODE: node index.js --pair
  if (process.argv.includes("--pair") && !hasSession()) {
    setTimeout(async () => {
      try {
        const num = await askQuestion("Enter WhatsApp number (e.g 2348012345678): ");
        const clean = num.replace(/\D/g, "");
        if (clean.length < 10) return console.log("❌ Invalid number");
        const code = await sock.requestPairingCode(clean);
        console.log("\n=================================");
        console.log("YOUR PAIRING CODE:", code);
        console.log("WhatsApp > Linked Devices > Link with phone number");
        console.log("=================================\n");
      } catch (e) {
        console.log("❌ Pairing error:", e.message);
      }
    }, 2000);
  }

  // MESSAGES
  sock.ev.on("messages.upsert", async ({ messages }) => {
    for (const m of messages) {
      if (!m.message) continue;
      try { await onMessage(sock, m); } catch (e) { console.log("[MSG ERROR]", e.message); }
    }
  });

  return sock;
}

function getSock() { return sock; }

module.exports = { startBailey, getSock };
