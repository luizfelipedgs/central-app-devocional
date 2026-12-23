// Estúdio: Identidade Visual, Frases, Carrosséis, Pastas, Projetos, ZIP e Reels.
const fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const archiver = require('archiver');
const store = require('./store');
const R = require('./render');
const G = require('./gemini');
const TPL = require('../shared/templates');

const db = () => store.load();
const page = (id) => db().pages.find((p) => p.id === Number(id)) || null;
const project = (id) => db().projects.find((p) => p.id === Number(id)) || null;
const clone = (o) => JSON.parse(JSON.stringify(o));
const limit = (n) => { let a = 0; const q = []; const next = () => { if (a >= n || !q.length) return; a++; const [fn, res, rej] = q.shift(); fn().then(res, rej).finally(() => { a--; next(); }); }; return (fn) => new Promise((res, rej) => { q.push([fn, res, rej]); next(); }); };
const gate = limit(4);

/* ---------- Identidade Visual ---------- */
const DEFAULT_PAGE = { name: 'App Devocional', handle: '@deuseusigo', niche: 'Devocional cristão, constância com Deus', language: 'pt',
  target_audience: 'Cristãos que querem ter um momento diário com Deus e não conseguem manter a constância',
  tone: 'Acolhedor, bíblico, direto e esperançoso. Frases curtas. Sem julgamento.',
  sample_caption: 'Dez minutos com Deus mudam o tom do seu dia inteiro. Comece hoje pelo App Devocional: um versículo, uma oração e um passo simples por dia.',
  default_cta: 'Comente AMÉM e receba o link do App Devocional.', caption_pattern: 'Gancho em 1 linha. 2 a 3 frases de desenvolvimento. CTA.', forbidden_words: '', logo_path: '' };

function listPages() { return db().pages; }
function savePage(p) {
  const d = db(); const t = store.now();
  if (p.handle) p.handle = '@' + String(p.handle).replace(/^@+/, '');
  if (p.id) { const i = d.pages.findIndex((x) => x.id === p.id); if (i < 0) throw new Error('Página não encontrada'); d.pages[i] = Object.assign(d.pages[i], p, { updated_at: t }); store.save(); return d.pages[i]; }
  const np = Object.assign({}, DEFAULT_PAGE, p, { id: store.nextId('page'), created_at: t, updated_at: t,
    frase_layout_json: p.frase_layout_json || clone(TPL.FRASE_DEFAULT), carousel_layout_json: p.carousel_layout_json || clone(TPL.CAROUSEL_DEFAULT) });
  d.pages.push(np); store.save(); return np;
}
function deletePage(id) { const d = db(); d.pages = d.pages.filter((p) => p.id !== Number(id)); d.projects.forEach((p) => { if (p.page_id === Number(id)) p.page_id = null; }); store.save(); }
function ensureDefaultPage() { if (!db().pages.length) savePage({}); }
function uploadAsset(src, kind) {
  const ext = path.extname(src) || '.png';
  const dst = path.join(store.dir(), 'assets', `${kind || 'img'}-${Date.now()}${Math.random().toString(36).slice(2, 5)}${ext}`);
  fs.copyFileSync(src, dst); return dst;
}

/* ---------- Pastas e Projetos ---------- */
function listFolders() { const d = db(); return d.folders.map((f) => Object.assign({}, f, { count: d.projects.filter((p) => p.folder_id === f.id).length })); }
function saveFolder(f) {
  const d = db();
  if (f.id) { const x = d.folders.find((y) => y.id === f.id); Object.assign(x, { name: f.name ?? x.name, description: f.description ?? x.description }); store.save(); return x; }
  const nf = { id: store.nextId('folder'), name: f.name || 'Nova pasta', description: f.description || '', created_at: store.now() }; d.folders.push(nf); store.save(); return nf;
}
function deleteFolder(id) { const d = db(); d.folders = d.folders.filter((f) => f.id !== Number(id)); d.projects.forEach((p) => { if (p.folder_id === Number(id)) p.folder_id = null; }); store.save(); }
function listProjects(filter) {
  let l = db().projects.slice().reverse();
  if (filter?.folder_id !== undefined) l = l.filter((p) => (p.folder_id ?? null) === (filter.folder_id === null ? null : Number(filter.folder_id)));
  if (filter?.studio_type) l = l.filter((p) => p.studio_type === filter.studio_type);
  return l;
}
function newProject(o) {
  const p = Object.assign({ status: 'ready', created_at: store.now(), updated_at: store.now(), caption: '', hashtags: '', output_files_json: [] }, o, { id: store.nextId('project') });
  db().projects.push(p); store.save(); return p;
}
function updateProject(id, patch) { const p = project(id); if (!p) throw new Error('Projeto não encontrado'); Object.assign(p, patch, { updated_at: store.now() }); store.save(); return p; }
function deleteProjects(ids) { const s = new Set(ids.map(Number)); const d = db(); d.projects.filter((p) => s.has(p.id)).forEach((p) => { try { fs.rmSync(path.join(store.dir(), 'saidas', String(p.id)), { recursive: true, force: true }); } catch {} }); d.projects = d.projects.filter((p) => !s.has(p.id)); store.save(); }
function moveProjects(ids, folderId) { const s = new Set(ids.map(Number)); db().projects.forEach((p) => { if (s.has(p.id)) p.folder_id = folderId === null ? null : Number(folderId); }); store.save(); }
async function duplicateProject(id, folderId) {
  const src = project(id); const p = newProject(Object.assign(clone(src), { id: undefined, folder_id: folderId !== undefined ? folderId : src.folder_id, title: src.title + ' (cópia)', output_files_json: [] }));
  delete p.reel_path;
  const dir = path.join(store.dir(), 'saidas', String(p.id)); fs.mkdirSync(dir, { recursive: true });
  p.output_files_json = src.output_files_json.map((f) => { const n = path.join(dir, path.basename(f)); try { fs.copyFileSync(f, n); } catch {} return n; });
  p.preview_path = p.output_files_json[0] || null; store.save(); return p;
}
async function duplicateFolder(id) {
  const f = db().folders.find((x) => x.id === Number(id)); const nf = saveFolder({ name: f.name + ' (cópia)', description: f.description });
  for (const p of listProjects({ folder_id: f.id })) await duplicateProject(p.id, nf.id);
  return nf;
}

/* ---------- Frases ---------- */
function splitPhrases(t) { return String(t || '').split(/\n\s*-{3,}\s*\n|^\s*-{3,}\s*$/m).map((s) => s.trim()).filter(Boolean); }

async function generateFrases({ page_id, folder_id, phrases_text, use_ai_caption, caption_pattern, layout_override }) {
  const pg = page(page_id); if (!pg) throw new Error('Escolha uma Identidade Visual.');
  const cfg = Object.assign({}, pg.frase_layout_json || TPL.FRASE_DEFAULT, layout_override || {});
  store.setSetting('last_frase_page_id', pg.id); store.setSetting('last_frase_layout_json', cfg);
  const blocks = splitPhrases(phrases_text); if (!blocks.length) throw new Error('Escreva pelo menos uma frase.');
  const out = await Promise.all(blocks.map(async (phrase, i) => {
    const p = newProject({ studio_type: 'frase', page_id: pg.id, folder_id: folder_id ?? null, title: phrase.replace(/==|\*\*/g, '').replace(/\s+/g, ' ').slice(0, 60), source_input: phrase, config_json: { phrase, layout: cfg, card_index: i + 1 } });
    const [file, cap] = await Promise.all([
      R.renderFraseCard(phrase, cfg, pg, i + 1, p.id),
      use_ai_caption ? gate(() => G.phraseCaption(phrase, pg, caption_pattern).catch(() => new Promise((r) => setTimeout(r, 2500)).then(() => G.phraseCaption(phrase, pg, caption_pattern))).catch((e) => ({ caption: '', hashtags: '', error: e.message }))) : Promise.resolve(null),
    ]);
    return updateProject(p.id, { output_files_json: [file], preview_path: file, caption: cap?.caption || '', hashtags: cap?.hashtags || '', caption_error: cap?.error || null });
  }));
  return out;
}
async function rerenderFrase(id, { phrase, layout, caption, hashtags }) {
  const p = project(id); const pg = page(p.page_id) || db().pages[0];
  const cfg = layout || p.config_json.layout; const ph = phrase ?? p.config_json.phrase;
  const file = await R.renderFraseCard(ph, cfg, pg, p.config_json.card_index || 1, p.id);
  for (const f of p.output_files_json) if (f !== file) fs.unlink(f, () => {});
  return updateProject(id, { config_json: Object.assign({}, p.config_json, { phrase: ph, layout: cfg }), output_files_json: [file], preview_path: file, title: ph.replace(/==|\*\*/g, '').replace(/\s+/g, ' ').slice(0, 60), caption: caption ?? p.caption, hashtags: hashtags ?? p.hashtags, reel_path: null });
}
async function ocrPrint(filePath, page_id, extra, plain, mode) {
  const b = fs.readFileSync(filePath); const mime = /\.jpe?g$/i.test(filePath) ? 'image/jpeg' : /\.webp$/i.test(filePath) ? 'image/webp' : 'image/png';
  return G.ocrPrint(b.toString('base64'), mime, page(page_id), extra, plain, mode);
}
async function replicate(id, targetIds) {
  const src = project(id); const out = [];
  const targets = targetIds?.length ? targetIds.map(page).filter(Boolean) : db().pages.filter((x) => x.id !== src.page_id);
  for (const pg of targets) {
    const r = await generateFrases({ page_id: pg.id, folder_id: src.folder_id, phrases_text: src.config_json.phrase, use_ai_caption: !!store.getSecret('gemini_api_key') });
    out.push(...r);
  }
  return out;
}

// Gera (ou refaz) legenda e hashtags de um projeto já criado
async function captionAI(id) {
  const p = project(id); const pg = page(p.page_id) || db().pages[0];
  const text = p.studio_type === 'frase' ? p.config_json.phrase : (p.config_json.slides || []).map((s) => s.text).join('\n');
  const c = await G.phraseCaption(text, pg, pg?.caption_pattern);
  return updateProject(id, { caption: c.caption || '', hashtags: c.hashtags || '', caption_error: null });
}

/* ---------- Carrosséis ---------- */
async function fillImages(slides, cfg, pg) {
  if ((cfg.template || '') === 'text_only') return slides;
  await Promise.all(slides.map((s) => s.photo || !s.photo_query ? null : gate(async () => { try { s.photo = await G.slideImage(s.photo_query, s.text, pg); } catch (e) { s.photo_error = e.message; } })));
  return slides;
}
async function generateCarousel({ page_id, folder_id, mode, slots, manual_slides, extra_instruction, layout_override, use_ai_caption, ai_images }) {
  const pg = page(page_id); if (!pg) throw new Error('Escolha uma Identidade Visual.');
  const cfg = Object.assign({}, pg.carousel_layout_json || TPL.CAROUSEL_DEFAULT, layout_override || {});
  const jobs = [];
  if (mode === 'manual') {
    const slides = (manual_slides || []).filter((s) => String(s.text || '').trim()).slice(0, 10).map((s, i) => ({ slide_number: i + 1, text: s.text, photo: s.photo || '', photo_query: s.photo_query || '' }));
    if (!slides.length) throw new Error('Escreva o texto de pelo menos um slide.');
    let cap = { caption: '', hashtags: '' };
    if (use_ai_caption) cap = await G.phraseCaption(slides.map((s) => s.text).join('\n'), pg, pg.caption_pattern).catch(() => cap);
    jobs.push({ title: slides[0].text.replace(/==/g, '').slice(0, 60), caption: cap.caption, hashtags: cap.hashtags, slides, source: 'manual' });
  } else {
    const list = mode === 'single' ? (slots || []).slice(0, 1) : (slots || []);
    if (!list.length || !list.every((s) => String(s.source_text || '').trim())) throw new Error('Escreva o tema de cada carrossel.');
    await Promise.all(list.map((s) => gate(async () => {
      const r = await G.carousel(s.source_text, Math.min(10, Math.max(3, Number(s.num_slides) || 7)), extra_instruction, pg);
      jobs.push({ title: r.title, caption: r.caption, hashtags: r.hashtags, slides: r.slides.map((x) => ({ slide_number: x.slide_number, text: x.text, photo_query: x.photo_query || '', layout_role: x.layout_role || '' })), source: s.source_text });
    })));
  }
  const out = [];
  for (const j of jobs) {
    if (ai_images !== false && mode !== 'manual') await fillImages(j.slides, cfg, pg);
    const p = newProject({ studio_type: 'carousel', page_id: pg.id, folder_id: folder_id ?? null, title: j.title, caption: j.caption, hashtags: j.hashtags, source_input: j.source, config_json: { slides: j.slides, layout: cfg } });
    const files = await R.renderCarousel(j.slides, cfg, pg, p.id);
    out.push(updateProject(p.id, { output_files_json: files, preview_path: files[0] }));
  }
  return out;
}
async function renderCarouselProject(id, { slides, layout, title, caption, hashtags }) {
  const p = project(id); const pg = page(p.page_id) || db().pages[0];
  const sl = slides || p.config_json.slides; const cfg = layout || p.config_json.layout;
  const files = await R.renderCarousel(sl, cfg, pg, p.id);
  for (const f of p.output_files_json) if (!files.includes(f)) fs.unlink(f, () => {});
  return updateProject(id, { config_json: { slides: sl, layout: cfg }, output_files_json: files, preview_path: files[0], title: title ?? p.title, caption: caption ?? p.caption, hashtags: hashtags ?? p.hashtags });
}
async function slideImageAI(query, text, page_id) { return G.slideImage(query, text, page(page_id)); }

/* ---------- Reels ---------- */
const ffmpegPath = () => {
  const { app } = require('electron');
  if (app.isPackaged) return path.join(process.resourcesPath, 'ffmpeg', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
  return require('ffmpeg' + '-static');
};
function listMusic() { const d = path.join(store.dir(), 'musicas'); return fs.readdirSync(d).filter((f) => /\.(mp3|m4a|wav|aac|ogg)$/i.test(f)).map((f) => ({ name: f.replace(/\.[^.]+$/, ''), path: path.join(d, f) })); }
function addMusic(src) { const d = path.join(store.dir(), 'musicas', path.basename(src)); fs.copyFileSync(src, d); return d; }
async function toReel(id, { audio_source, start_seconds = 0, duration_seconds = 8, bg_color }) {
  const p = project(id); if (p.studio_type !== 'frase') throw new Error('Só cards de frase viram Reels.');
  const pg = page(p.page_id) || db().pages[0];
  const frame = await R.renderReelFrame(p.config_json.phrase, p.config_json.layout, pg, p.config_json.card_index || 1, p.id, bg_color);
  const out = path.join(store.dir(), 'saidas', String(p.id), `reels-${Date.now()}.mp4`);
  const dur = Math.max(3, Math.min(60, Number(duration_seconds) || 8));
  const args = ['-y', '-loop', '1', '-framerate', '30', '-i', frame];
  if (audio_source) args.push('-ss', String(Number(start_seconds) || 0), '-i', audio_source);
  args.push('-t', String(dur), '-vf', 'scale=1080:1920,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-r', '30');
  if (audio_source) args.push('-c:a', 'aac', '-b:a', '192k', '-af', `afade=t=out:st=${Math.max(0, dur - 1)}:d=1`, '-shortest');
  args.push('-movflags', '+faststart', out);
  await new Promise((res, rej) => { const c = spawn(ffmpegPath(), args); let err = ''; c.stderr.on('data', (d) => { err = (err + d).slice(-2000); }); c.on('close', (code) => (code === 0 ? res() : rej(new Error('FFmpeg: ' + err.split('\n').slice(-3).join(' '))))); c.on('error', rej); });
  fs.unlink(frame, () => {});
  return updateProject(id, { reel_path: out });
}

/* ---------- ZIP ---------- */
function captionText(p) { return [p.caption, p.hashtags].filter(Boolean).join('\n\n'); }
function zipProjects(projects, dest) {
  return new Promise((res, rej) => {
    const out = fs.createWriteStream(dest); const z = archiver('zip', { zlib: { level: 6 } });
    out.on('close', () => res(dest)); z.on('error', rej); z.pipe(out);
    let leg = '';
    projects.forEach((p, i) => {
      const base = `${String(i + 1).padStart(2, '0')}-${(p.title || 'post').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 40) || 'post'}`;
      p.output_files_json.forEach((f, k) => { if (fs.existsSync(f)) z.file(f, { name: p.output_files_json.length > 1 ? `${base}/${String(k + 1).padStart(2, '0')}.png` : `${base}.png` }); });
      if (p.reel_path && fs.existsSync(p.reel_path)) z.file(p.reel_path, { name: `${base}-reels.mp4` });
      leg += `===== ${base} =====\n${captionText(p)}\n\n`;
    });
    z.append(leg, { name: 'legendas.txt' }); z.finalize();
  });
}

module.exports = { DEFAULT_PAGE, listPages, savePage, deletePage, ensureDefaultPage, uploadAsset, page, project,
  listFolders, saveFolder, deleteFolder, duplicateFolder, listProjects, updateProject, deleteProjects, moveProjects, duplicateProject,
  captionAI, generateFrases, rerenderFrase, ocrPrint, replicate, generateCarousel, renderCarouselProject, slideImageAI,
  listMusic, addMusic, toReel, zipProjects, captionText, splitPhrases };
