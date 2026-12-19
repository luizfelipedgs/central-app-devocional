// Banco local do estúdio (arquivo JSON) + segredos guardados com a criptografia do sistema.
const fs = require('fs'), path = require('path');
const { app, safeStorage } = require('electron');

const dir = () => path.join(app.getPath('userData'), 'estudio');
const file = () => path.join(dir(), 'estudio.json');
let db = null;
const empty = () => ({ seq: { page: 0, folder: 0, project: 0 }, pages: [], folders: [], projects: [], settings: {}, secrets: {} });

function load() {
  if (db) return db;
  fs.mkdirSync(dir(), { recursive: true });
  for (const d of ['assets', 'saidas', 'musicas', 'tmp']) fs.mkdirSync(path.join(dir(), d), { recursive: true });
  try { db = Object.assign(empty(), JSON.parse(fs.readFileSync(file(), 'utf8'))); } catch { db = empty(); }
  return db;
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = file() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
    fs.renameSync(tmp, file());
  }, 120);
}
const now = () => new Date().toISOString();
const nextId = (k) => ++load().seq[k];

function setSecret(key, value) {
  const d = load();
  if (!value) { delete d.secrets[key]; save(); return; }
  d.secrets[key] = safeStorage.isEncryptionAvailable() ? 'enc:' + safeStorage.encryptString(value).toString('base64') : 'raw:' + value;
  save();
}
function getSecret(key) {
  const v = load().secrets[key];
  if (!v) return '';
  if (v.startsWith('enc:')) { try { return safeStorage.decryptString(Buffer.from(v.slice(4), 'base64')); } catch { return ''; } }
  return v.slice(4);
}
const getSetting = (k, def) => (k in load().settings ? load().settings[k] : def);
const setSetting = (k, v) => { load().settings[k] = v; save(); };

module.exports = { load, save, now, nextId, dir, setSecret, getSecret, getSetting, setSetting };
