const fs = require("fs");
const path = require("path");
const { useMultiFileAuthState } = require("@whiskeysockets/baileys");

const SESSION_DIR = "./session";

function digits(v) {
  return String(v || "").split(":")[0].replace(/\D/g, "");
}

async function loadSession() {
  if (!fs.existsSync(SESSION_DIR)) fs.mkdirSync(SESSION_DIR, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
  return { state, saveCreds };
}

function hasSession() {
  try {
    return fs.existsSync(path.join(SESSION_DIR, "creds.json"));
  } catch { return false; }
}

function clearSession() {
  try {
    if (fs.existsSync(SESSION_DIR)) fs.rmSync(SESSION_DIR, { recursive: true, force: true });
    fs.mkdirSync(SESSION_DIR, { recursive: true });
    return true;
  } catch (e) {
    console.log("[SESSION CLEAR ERROR]", e.message);
    return false;
  }
}

module.exports = { loadSession, hasSession, clearSession, SESSION_DIR, digits };
