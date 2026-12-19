// Renderiza o HTML dos modelos em PNG no tamanho oficial, com o Chromium do próprio programa.
const fs = require('fs'), path = require('path');
const { BrowserWindow } = require('electron');
const store = require('./store');
const TPL = require('../shared/templates');
const fontsDir = path.join(__dirname, 'fonts');

let win = null, queue = Promise.resolve();
function getWin() {
  if (win && !win.isDestroyed()) return win;
  win = new BrowserWindow({ show: false, width: 1080, height: 1920, useContentSize: true, frame: false,
    webPreferences: { offscreen: true, javascript: false, backgroundThrottling: false } });
  win.webContents.setZoomFactor(1);
  return win;
}

function renderHtml(html, outPath, width, height) {
  const job = async () => {
    const w = getWin();
    w.setContentSize(width, height);
    const tmp = path.join(store.dir(), 'tmp', 'r' + Date.now() + Math.random().toString(36).slice(2, 6) + '.html');
    fs.writeFileSync(tmp, html);
    await w.loadFile(tmp);
    // espera fontes e imagens
    await new Promise((r) => setTimeout(r, 60));
    await w.webContents.executeJavaScript('document.fonts.ready.then(()=>Promise.all([...document.images].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}))))', true).catch(() => {});
    await new Promise((r) => setTimeout(r, 80));
    const img = await w.webContents.capturePage({ x: 0, y: 0, width, height });
    let out = img;
    const sz = img.getSize();
    if (sz.width !== width || sz.height !== height) out = img.resize({ width, height, quality: 'best' });
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, out.toPNG());
    fs.unlink(tmp, () => {});
    return outPath;
  };
  const p = queue.then(job, job);
  queue = p.catch(() => {});
  return p;
}

const outDir = (pid) => path.join(store.dir(), 'saidas', String(pid));

async function renderFraseCard(phrase, cfg, page, index, pid) {
  const file = path.join(outDir(pid), `frase-${Date.now()}.png`);
  return renderHtml(TPL.fraseHTML(phrase, cfg, page, index, { fontsDir }), file, 1080, 1350);
}
async function renderCarousel(slides, cfg, page, pid) {
  const files = [];
  const stamp = Date.now();
  for (let i = 0; i < slides.length; i++) {
    const file = path.join(outDir(pid), `slide-${stamp}-${String(i + 1).padStart(2, '0')}.png`);
    files.push(await renderHtml(TPL.carouselSlideHTML(slides[i], cfg, page, i + 1, slides.length, { fontsDir }), file, 1080, 1350));
  }
  return files;
}
async function renderReelFrame(phrase, cfg, page, index, pid, bg) {
  const file = path.join(outDir(pid), `reel-${Date.now()}.png`);
  return renderHtml(TPL.reelHTML(phrase, cfg, page, index, { fontsDir, bg_color: bg }), file, 1080, 1920);
}
module.exports = { renderFraseCard, renderCarousel, renderReelFrame, fontsDir, renderHtml };
