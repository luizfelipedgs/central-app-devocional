// Central App Devocional: janela principal, atualizações automáticas e ponte com o estúdio local.
const { app, BrowserWindow, ipcMain, dialog, shell, Menu, safeStorage } = require('electron');
const path = require('path'), fs = require('fs');
const store = require('./store');

if (!app.requestSingleInstanceLock()) { app.quit(); }
// Qualquer erro na abertura aparece numa janela, em vez de o programa fechar em silêncio.
function fatal(e) {
  try { fs.appendFileSync(path.join(app.getPath('userData'), 'erros.log'), new Date().toISOString() + ' ' + (e?.stack || e) + '\n'); } catch {}
  try { dialog.showErrorBox('Central App Devocional', 'Não foi possível abrir o programa.\n\n' + (e?.message || e)); } catch {}
}
process.on('uncaughtException', fatal);
let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1100, minHeight: 700, show: false, backgroundColor: '#FFFFFF',
    title: 'Central App Devocional', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false, webSecurity: true },
  });
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  win.loadFile(path.join(__dirname, '..', 'ui', 'dist', 'index.html'));
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.on('closed', () => { win = null; if (process.platform !== 'darwin') app.quit(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
const send = (ch, ...a) => { if (win && !win.isDestroyed()) win.webContents.send(ch, ...a); };

/* ---------- Atualização automática ---------- */
function setupUpdater() {
  if (!app.isPackaged) return;
  let au;
  try { au = require('electron-updater').autoUpdater; } catch { return; }
  // No Mac sem assinatura da Apple a instalação automática não é permitida: o programa avisa e abre a página de download.
  const manual = process.platform === 'darwin';
  au.autoDownload = !manual; au.autoInstallOnAppQuit = true;
  au.on('update-available', (i) => send('update', manual ? { state: 'manual', version: i.version } : { state: 'downloading', version: i.version }));
  au.on('download-progress', (p) => send('update', { state: 'downloading', percent: Math.round(p.percent) }));
  au.on('update-downloaded', (i) => send('update', { state: 'ready', version: i.version }));
  au.on('error', () => {});
  const check = () => au.checkForUpdates().catch(() => {});
  setTimeout(check, 4000); setInterval(check, 30 * 60e3);
  handlers.updateInstall = () => manual ? shell.openExternal('https://github.com/luizfelipedgs/central-app-devocional/releases/latest') : au.quitAndInstall(false, true);
}

/* ---------- Ponte com a interface ---------- */
const handlers = {};
function reg(obj) { Object.assign(handlers, obj); }
ipcMain.handle('call', async (_e, name, ...args) => {
  const fn = handlers[name]; if (!fn) throw new Error('Função desconhecida: ' + name);
  return fn(...args);
});

app.whenReady().then(() => { try {
  store.load();
  const S = require('./studio'), T = require('./telegram'), K = require('./kiwify'), R = require('./render');
  S.ensureDefaultPage();
  T.setListener((what) => send('studio-changed', what));
  reg({
    appInfo: () => ({ version: app.getVersion(), platform: process.platform, fontsDir: R.fontsDir, dataDir: store.dir(), packaged: app.isPackaged, demo: !app.isPackaged && process.env.CENTRAL_DEMO ? JSON.parse(fs.readFileSync(process.env.CENTRAL_DEMO, 'utf8')) : null }),
    // sessão do painel (token do Supabase guardado com criptografia do sistema)
    sessionGet: () => store.getSecret('supabase_session') || null,
    sessionSet: (v) => store.setSecret('supabase_session', v || ''),
    // arquivos
    pickFiles: async (opts) => (await dialog.showOpenDialog(win, { properties: opts?.multi ? ['openFile', 'multiSelections'] : ['openFile'], filters: opts?.filters })).filePaths,
    saveZip: async (ids, name) => {
      const r = await dialog.showSaveDialog(win, { defaultPath: (name || 'posts') + '.zip', filters: [{ name: 'ZIP', extensions: ['zip'] }] });
      if (r.canceled) return null; return S.zipProjects(ids.map(S.project).filter(Boolean), r.filePath);
    },
    saveFolderZip: async (fid) => {
      const f = S.listFolders().find((x) => x.id === fid);
      const r = await dialog.showSaveDialog(win, { defaultPath: (f?.name || 'pasta') + '.zip', filters: [{ name: 'ZIP', extensions: ['zip'] }] });
      if (r.canceled) return null; return S.zipProjects(S.listProjects({ folder_id: fid }).reverse(), r.filePath);
    },
    showItem: (p) => shell.showItemInFolder(p), openExternal: (u) => shell.openExternal(u),
    // configurações
    settingsGet: () => ({ gemini: !!store.getSecret('gemini_api_key'), gemini_model: /^gemini-(1|2)\./.test(store.getSetting('gemini_model', '')) || !store.getSetting('gemini_model', '') ? 'gemini-3.5-flash-lite' : store.getSetting('gemini_model'), gemini_image_model: /^gemini-(1|2)\./.test(store.getSetting('gemini_image_model', '')) || !store.getSetting('gemini_image_model', '') ? 'gemini-3.1-flash-image' : store.getSetting('gemini_image_model'), kiwify: K.connected(), telegram: T.status(), encrypted: safeStorage.isEncryptionAvailable() }),
    settingsSet: (o) => { if ('gemini_api_key' in o) store.setSecret('gemini_api_key', o.gemini_api_key); for (const k of ['gemini_model', 'gemini_image_model']) if (o[k]) store.setSetting(k, o[k]); return true; },
    geminiTest: () => require('./gemini').test(),
    // estúdio
    pagesList: S.listPages, pageSave: S.savePage, pageDelete: S.deletePage, assetUpload: S.uploadAsset,
    foldersList: S.listFolders, folderSave: S.saveFolder, folderDelete: S.deleteFolder, folderDuplicate: S.duplicateFolder,
    projectsList: S.listProjects, projectUpdate: S.updateProject, projectsDelete: S.deleteProjects, projectsMove: S.moveProjects, projectDuplicate: S.duplicateProject,
    captionAI: S.captionAI, frasesGenerate: S.generateFrases, fraseRerender: S.rerenderFrase, fraseOcr: S.ocrPrint, fraseReplicate: S.replicate,
    carouselGenerate: S.generateCarousel, carouselRender: S.renderCarouselProject, slideImage: S.slideImageAI,
    musicList: S.listMusic, musicAdd: S.addMusic, toReel: S.toReel,
    // telegram
    tgConfigure: T.configure, tgStatus: T.status, tgDisconnect: T.disconnect, tgSendProject: T.sendProject, tgSendFolder: T.sendFolder,
    // kiwify do próprio usuário
    kiwifyConnect: K.connect, kiwifyDisconnect: K.disconnect, kiwifySales: K.sales, kiwifyStats: K.stats,
  });
  if (process.env.CENTRAL_SELFTEST) {
    // verificação automática do pacote: gera um card e um Reels e encerra
    (async () => { try { const [p] = await S.generateFrases({ page_id: S.listPages()[0].id, phrases_text: 'Teste ==Central==', use_ai_caption: false }); const r = await S.toReel(p.id, { duration_seconds: 3 }); fs.writeFileSync(process.env.CENTRAL_SELFTEST, JSON.stringify({ png: p.preview_path, mp4: r.reel_path })); } catch (e) { fs.writeFileSync(process.env.CENTRAL_SELFTEST, 'ERRO ' + e.stack); } app.exit(0); })();
    return;
  }
  createWindow();
  setupUpdater();
  T.start();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  } catch (e) { fatal(e); app.quit(); }
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
