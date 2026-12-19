// Captura uma tela da interface (modo demonstração) para conferência visual.
const { app, BrowserWindow } = require('electron');
const path = require('path');
process.env.CENTRAL_DEMO = process.env.CENTRAL_DEMO || '';
require('../main/main.js');
app.whenReady().then(() => setTimeout(async () => {
  const w = BrowserWindow.getAllWindows().find((x) => x.isVisible()) || BrowserWindow.getAllWindows()[0];
  w.setSize(1600, 1000);
  await new Promise((r) => setTimeout(r, Number(process.env.SHOT_WAIT || 6500)));
  if (process.env.SHOT_JS) await w.webContents.executeJavaScript(process.env.SHOT_JS).catch((e) => console.log('js err', e.message));
  await new Promise((r) => setTimeout(r, 1500));
  const img = await w.webContents.capturePage();
  require('fs').writeFileSync(process.env.SHOT_OUT || '/tmp/shot.png', img.toPNG());
  app.exit(0);
}, 500));
