const { app, BrowserWindow, ipcMain, safeStorage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const API = 'https://halide-releases-production.up.railway.app';
const sessionFile = () => path.join(app.getPath('userData'), 'halide-session.bin');
let sessionToken = null;

function loadSession() {
  try {
    const file = sessionFile();
    if (safeStorage.isEncryptionAvailable() && fs.existsSync(file)) {
      sessionToken = safeStorage.decryptString(fs.readFileSync(file));
    }
  } catch {
    sessionToken = null;
  }
}

function saveSession(token) {
  sessionToken = token;
  const file = sessionFile();
  if (!token) {
    try { fs.rmSync(file, { force: true }); } catch {}
    return;
  }
  if (!safeStorage.isEncryptionAvailable()) {
    sessionToken = null;
    throw new Error('Secure session storage is unavailable on this computer.');
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, safeStorage.encryptString(token), { mode: 0o600 });
}

ipcMain.handle('halide:request', async (_event, { method = 'GET', route, body }) => {
  const allowedMethods = ['GET', 'POST', 'PUT', 'DELETE'];
  if (typeof route !== 'string' || !/^\/api\/(me|signup|login|logout|projects(?:\/\d{1,15})?)$/.test(route) || !allowedMethods.includes(method)) {
    throw new Error('Unsupported Halide API request.');
  }
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (sessionToken) headers.Cookie = 'sid=' + sessionToken;
  let response;
  try {
    response = await fetch(API + route, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new Error('The Halide server took too long to respond. Check your connection and try again.');
    }
    throw new Error('Could not connect to the Halide server. Check your internet connection and try again.');
  }
  const cookies = response.headers.getSetCookie?.() || [];
  const sid = cookies.map(value => value.match(/(?:^|;\s*)sid=([^;]+)/)).find(Boolean);
  if (sid) saveSession(decodeURIComponent(sid[1]));
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error(data.error || 'The Halide server could not be reached.');
  if (route === '/api/logout') saveSession(null);
  return data;
});

const open = () => new BrowserWindow({
  width: 1400,
  height: 900,
  autoHideMenuBar: true,
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true
  }
}).loadFile('app/index.html');

app.whenReady().then(() => {
  loadSession();
  open();
  app.on('activate', () => BrowserWindow.getAllWindows().length || open());
});
app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
