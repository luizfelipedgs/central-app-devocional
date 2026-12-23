import { S, TPL, esc, I, call, toast, busy, fileUrl, copy, $, $$ } from './core.js';

export const ST = { pages: [], folders: [], projects: [], music: [], fontsDir: '', loaded: false,
  idTab: 'perfil', editPage: null, frases: { page_id: null, folder_id: '', text: '', ai: true, pattern: '', override: {} }, fraseResults: [],
  car: { page_id: null, folder_id: '', mode: 'single', slots: [{ source_text: '', num_slides: 7 }], manual: [{ text: '' }, { text: '' }, { text: '' }], extra: '', ai: true, images: true, template: '' }, carResults: [],
  folderSel: 'all', selected: new Set(), pastasTab: 'projetos', tg: null, settings: null, modal: null };
export const FORM = {}; const ON = {};
export const rerender = { fn: () => {} };

export async function loadStudio(force) {
  if (ST.loaded && !force) return;
  const [pages, folders, projects, music, info] = await Promise.all([call('pagesList'), call('foldersList'), call('projectsList'), call('musicList'), call('appInfo')]);
  Object.assign(ST, { pages, folders, projects, music, fontsDir: info.fontsDir, loaded: true });
  if (!ST.frases.page_id && pages[0]) ST.frases.page_id = pages[0].id;
  if (!ST.car.page_id && pages[0]) ST.car.page_id = pages[0].id;
}
const page = (id) => ST.pages.find((p) => p.id === Number(id));

/* ---------- controles ligados a objetos ---------- */
const get = (o, k) => k.split('.').reduce((a, p) => a?.[p], o);
function set(o, k, v) { const ps = k.split('.'); let a = o; for (const p of ps.slice(0, -1)) a = a[p] = a[p] ?? {}; a[ps.at(-1)] = v; }
export function onFormInput(e) {
  const el = e.target.closest('[data-o]'); if (!el) return;
  const o = FORM[el.dataset.o]; if (!o) return;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'range' || el.dataset.num) v = Number(v);
  set(o, el.dataset.k, v);
  const lab = el.parentElement?.querySelector('.rv'); if (lab) lab.textContent = v;
  ON[el.dataset.o]?.(el.dataset.k);
}
const c = {
  text: (o, k, l, ph) => `<label class="f">${l}</label><input class="in" data-o="${o}" data-k="${k}" value="${esc(get(FORM[o], k) ?? '')}" placeholder="${esc(ph || '')}">`,
  area: (o, k, l, ph, rows = 3) => `<label class="f">${l}</label><textarea class="in" rows="${rows}" data-o="${o}" data-k="${k}" placeholder="${esc(ph || '')}">${esc(get(FORM[o], k) ?? '')}</textarea>`,
  color: (o, k, l) => `<div><label class="f">${l}</label><div class="row"><input type="color" data-o="${o}" data-k="${k}" value="${esc(get(FORM[o], k) || '#000000')}"><span class="mono small muted">${esc(get(FORM[o], k) || '')}</span></div></div>`,
  range: (o, k, l, a, b, s = 1) => `<div><label class="f">${l}: <span class="rv mono">${get(FORM[o], k)}</span></label><input type="range" min="${a}" max="${b}" step="${s}" data-o="${o}" data-k="${k}" value="${get(FORM[o], k)}"></div>`,
  sel: (o, k, l, opts, num) => `<div><label class="f">${l}</label><select class="in" data-o="${o}" data-k="${k}" ${num ? 'data-num="1"' : ''}>${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(get(FORM[o], k)) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`,
  check: (o, k, l) => `<label class="row" style="margin-top:12px;gap:8px;font-weight:500"><input type="checkbox" data-o="${o}" data-k="${k}" ${get(FORM[o], k) ? 'checked' : ''}>${l}</label>`,
};
const FONTS = () => TPL.FONTS.map((f) => [f, f]);
const WEIGHTS = [['400', 'Regular'], ['500', 'Médio'], ['600', 'Semibold'], ['700', 'Negrito'], ['800', 'Extra'], ['900', 'Black']];
const ALIGN = [['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']];
const FRASE_TPL = [['white', 'Fundo branco'], ['black', 'Fundo preto'], ['photo_bg', 'Foto de fundo']];
const CAR_TPL = [['photo_top_gradient', 'Foto no topo + degradê'], ['photo_top_text_bottom', 'Foto no topo + bloco'], ['full_photo_gradient', 'Foto cheia + degradê'], ['text_top_photo_bottom', 'Texto claro em cima + foto'], ['text_top_photo_bottom_dark', 'Texto escuro em cima + foto'], ['text_only', 'Só texto'], ['custom_layers', 'Camadas livres']];
const HPOS = [['top-left', 'Topo esquerda'], ['top-center', 'Topo centro'], ['top-right', 'Topo direita'], ['bottom-left', 'Base esquerda'], ['bottom-center', 'Base centro'], ['bottom-right', 'Base direita']];

function fraseControls(o, compact) {
  const f = FORM[o];
  return `<div class="ctl-grid">${c.sel(o, 'template', 'Modelo', FRASE_TPL)}${c.sel(o, 'font_family', 'Fonte', FONTS())}
  ${f.template !== 'photo_bg' ? c.color(o, 'bg_color', 'Fundo') : c.range(o, 'image_opacity', 'Escurecer foto', 0, 0.9, 0.05)}${c.color(o, 'text_color', 'Texto')}
  ${c.color(o, 'highlight_color', 'Destaque ==pincel==')}${c.color(o, 'handle_color', 'Cor do @')}
  ${c.sel(o, 'font_weight', 'Peso', WEIGHTS)}${c.sel(o, 'align', 'Alinhamento', ALIGN)}
  ${c.range(o, 'font_size', 'Tamanho', 28, 110)}${c.range(o, 'line_height', 'Entrelinha', 1, 1.8, 0.05)}
  ${c.range(o, 'letter_spacing', 'Espaçamento', -3, 8, 0.5)}${c.range(o, 'margin_x', 'Margem lateral', 40, 220)}
  ${c.sel(o, 'handle_pos', 'Posição do @', HPOS)}${c.range(o, 'handle_size', 'Tamanho do @', 16, 44)}
  ${compact ? '' : c.sel(o, 'texture', 'Textura', [['none', 'Nenhuma'], ['grain', 'Granulado'], ['paper', 'Papel']])}</div>
  <div class="row wrap" style="gap:18px">${c.check(o, 'text_shadow', 'Sombra')}${c.check(o, 'text_outline', 'Contorno')}${c.check(o, 'pill_bg', 'Fundo atrás do texto')}${c.check(o, 'show_logo', 'Logo junto do @')}</div>
  ${f.template === 'photo_bg' ? photoSlots(o) : ''}`;
}
function photoSlots(o) {
  const l = FORM[o].bg_image_paths || [];
  return `<label class="f">Fotos de fundo (até 5, em rodízio entre os cards)</label><div class="row wrap">${l.map((p, i) => `<div style="position:relative"><img src="${fileUrl(p)}" style="width:64px;height:80px;object-fit:cover;border-radius:8px"><button class="icon-btn" style="position:absolute;right:-8px;top:-8px;width:24px;height:24px" data-a="bgdel" data-o="${o}" data-v="${i}">✕</button></div>`).join('')}
  ${l.length < 5 ? `<button class="btn sm" data-a="bgadd" data-o="${o}">${I('img')}Adicionar foto</button>` : ''}</div>`;
}
function carControls(o) {
  return `<div class="ctl-grid">${c.sel(o, 'template', 'Modelo', CAR_TPL)}${c.sel(o, 'font_family', 'Fonte', FONTS())}
  ${c.color(o, 'bg_color', 'Fundo')}${c.color(o, 'text_color', 'Texto')}
  ${c.color(o, 'highlight_color', 'Destaque ==pincel==')}${c.sel(o, 'font_weight', 'Peso', WEIGHTS)}
  ${c.range(o, 'font_size', 'Tamanho', 28, 90)}${c.range(o, 'line_height', 'Entrelinha', 1, 1.6, 0.05)}
  ${c.sel(o, 'align', 'Alinhamento', ALIGN)}${c.range(o, 'letter_spacing', 'Espaçamento', -3, 8, 0.5)}
  ${c.sel(o, 'brand_mode', 'Marca no slide', [['handle', 'Só o @'], ['logo', 'Só a logo'], ['none', 'Nenhuma']])}${c.sel(o, 'brand_pos', 'Posição da marca', [['bottom_left', 'Base esquerda'], ['bottom_center', 'Base centro'], ['above_title_center', 'Acima do texto'], ['top_right', 'Topo direita']])}</div>
  ${c.check(o, 'show_counter', 'Mostrar contador 1/7')}`;
}

/* ---------- prévia ---------- */
export function preview(html, w, h, width) {
  const s = width / w;
  return `<div class="prev" style="width:${Math.round(w * s)}px;height:${Math.round(h * s)}px"><iframe srcdoc="${esc(html)}" style="width:${w}px;height:${h}px;transform:scale(${s})"></iframe></div>`;
}
const fraseHTML = (ph, cfg, pg, i) => TPL.fraseHTML(ph || 'Escreva sua frase e ==destaque== a parte mais forte.', cfg, pg, i || 1, { fontsDir: ST.fontsDir });
const slideHTML = (sl, cfg, pg, i, n) => TPL.carouselSlideHTML(sl, cfg, pg, i, n, { fontsDir: ST.fontsDir });
function swapPreview(id, html, w, h, width) { const el = document.getElementById(id); if (el) el.innerHTML = preview(html, w, h, width); }

/* ============ IDENTIDADE VISUAL ============ */
export function viewIdentidade() {
  const p = ST.editPage;
  if (!p) return `<div class="row between"><p class="muted">Cada página guarda o perfil editorial e os modelos visuais usados nos estúdios.</p><button class="btn gold" data-a="pagenew">${I('plus')}Nova página</button></div>
  <div class="grid g3">${ST.pages.map((pg) => `<div class="card"><div class="row">${pg.logo_path ? `<img src="${fileUrl(pg.logo_path)}" style="width:52px;height:52px;border-radius:50%;object-fit:cover">` : `<div class="avatar" style="width:52px;height:52px">${esc((pg.name || '?')[0])}</div>`}<div class="grow"><h3>${esc(pg.name)}</h3><div class="muted small">${esc(pg.handle || '')}</div></div></div>
   <p class="muted small" style="margin:12px 0">${esc(pg.niche || '')}</p><div class="row">${preview(fraseHTML('Seu ==momento com Deus== começa aqui.', pg.frase_layout_json, pg), 1080, 1350, 120)}${preview(slideHTML({ text: 'Capa do ==carrossel==' }, pg.carousel_layout_json, pg, 1, 7), 1080, 1350, 120)}</div>
   <div class="row" style="margin-top:14px"><button class="btn sm gold" data-a="pageedit" data-id="${pg.id}">${I('edit')}Editar</button><button class="btn sm danger" data-a="pagedel" data-id="${pg.id}">${I('trash')}Excluir</button></div></div>`).join('')}</div>`;
  FORM.pg = p; FORM.pgf = p.frase_layout_json; FORM.pgc = p.carousel_layout_json;
  ON.pgf = (k) => { if (['template'].includes(k)) return rerender.fn(); swapPreview('pv_f', fraseHTML('Seu ==momento com Deus== começa aqui. Um passo por dia.', p.frase_layout_json, p), 1080, 1350, 380); };
  ON.pgc = (k) => { if (k === 'template') return rerender.fn(); drawCarPrev(); };
  ON.pg = () => { if (ST.idTab === 'frases') ON.pgf(); if (ST.idTab === 'carrossel') drawCarPrev(); };
  const drawCarPrev = () => { const el = document.getElementById('pv_c'); if (el) el.innerHTML = [{ text: 'Como ter ==constância== com Deus em 10 minutos' }, { text: 'Escolha um horário fixo e trate esse momento como um ==compromisso==.' }].map((s, i) => preview(slideHTML(s, p.carousel_layout_json, p, i + 1, 7), 1080, 1350, 280)).join(''); };
  setTimeout(() => { if (ST.idTab === 'carrossel') drawCarPrev(); });
  const tab = ST.idTab;
  return `<div class="row between"><button class="btn ghost" data-a="pageback">← Voltar</button><button class="btn gold" data-a="pagesave">${I('check')}Salvar página</button></div>
  <div class="card"><div class="tabs">${[['perfil', 'Perfil editorial'], ['frases', 'Modelo de Frases'], ['carrossel', 'Modelo de Carrossel']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-a="idtab" data-v="${k}">${l}</button>`).join('')}</div>
  ${tab === 'perfil' ? `<div class="grid g2"><div>${c.text('pg', 'name', 'Nome da página')}${c.text('pg', 'handle', '@ do perfil', '@deuseusigo')}${c.text('pg', 'niche', 'Nicho')}${c.text('pg', 'target_audience', 'Público-alvo')}${c.area('pg', 'tone', 'Tom de voz')}
    <label class="f">Logo / avatar</label><div class="row">${p.logo_path ? `<img src="${fileUrl(p.logo_path)}" style="width:56px;height:56px;border-radius:50%;object-fit:cover">` : ''}<button class="btn sm" data-a="logoup">${I('img')}Enviar logo</button>${p.logo_path ? '<button class="btn sm danger" data-a="logodel">Remover</button>' : ''}</div></div>
    <div>${c.area('pg', 'sample_caption', 'Exemplo de legenda da página', '', 5)}${c.text('pg', 'default_cta', 'CTA padrão')}${c.area('pg', 'caption_pattern', 'Estrutura da legenda', 'Ex.: gancho em 1 linha, 2 frases, CTA')}${c.text('pg', 'forbidden_words', 'Palavras a evitar')}</div></div>` : ''}
  ${tab === 'frases' ? `<div class="grid g2"><div>${fraseControls('pgf')}</div><div class="prev-box" id="pv_f">${preview(fraseHTML('Seu ==momento com Deus== começa aqui. Um passo por dia.', p.frase_layout_json, p), 1080, 1350, 380)}</div></div>` : ''}
  ${tab === 'carrossel' ? `<div class="grid g2"><div>${carControls('pgc')}</div><div class="prev-box" style="gap:12px" id="pv_c"></div></div>` : ''}</div>`;
}

/* ============ FRASES ============ */
function opts(list, sel, empty) { return (empty ? `<option value="">${empty}</option>` : '') + list.map((x) => `<option value="${x.id}" ${String(sel) === String(x.id) ? 'selected' : ''}>${esc(x.name)}</option>`).join(''); }
export function viewFrases() {
  const F = ST.frases; FORM.fr = F; const pg = page(F.page_id);
  F.override = F.override || {};
  FORM.fro = F.override;
  const cfg = () => Object.assign({}, pg?.frase_layout_json, F.override);
  const first = () => (F.text.split(/\n\s*-{3,}\s*\n/)[0] || '').trim();
  ON.fr = (k) => { if (k === 'page_id') { F.override = {}; return rerender.fn(); } swapPreview('pv_fr', fraseHTML(first(), cfg(), pg), 1080, 1350, 360); const n = document.getElementById('fr_n'); if (n) n.textContent = TPL && F.text.trim() ? F.text.split(/\n\s*-{3,}\s*\n/).filter((s) => s.trim()).length : 0; };
  ON.fro = (k) => { if (k === 'template') return rerender.fn(); ON.fr(); };
  if (F.override.template === 'photo_bg' && !F.override.bg_image_paths) F.override.bg_image_paths = (pg?.frase_layout_json?.bg_image_paths || []).slice();
  const t = F.override.template || pg?.frase_layout_json?.template;
  return `<div class="grid g32"><div class="card">
   <div class="grid g2" style="gap:12px">${`<div><label class="f">Identidade Visual</label><select class="in" data-o="fr" data-k="page_id" data-num="1">${opts(ST.pages, F.page_id)}</select></div>`}<div><label class="f">Salvar na pasta</label><select class="in" data-o="fr" data-k="folder_id">${opts(ST.folders, F.folder_id, 'Sem pasta')}</select></div></div>
   ${c.area('fr', 'text', 'Frases (separe várias com uma linha ---)', 'Deus não te esqueceu. ==Ele está preparando o seu tempo.==\n---\nOutra frase...', 9)}
   <p class="muted small" style="margin-top:6px">Use ==trecho== para o destaque de pincel e **trecho** para negrito. Cards na fila: <b id="fr_n">${F.text.trim() ? F.text.split(/\n\s*-{3,}\s*\n/).filter((s) => s.trim()).length : 0}</b></p>
   <div class="row wrap" style="margin-top:8px"><button class="btn sm" data-a="ocr" data-v="copy">${I('img')}Copiar texto de um print</button><button class="btn sm" data-a="ocr" data-v="adapt">${I('wand')}Ler print e reescrever com a minha voz</button></div>
   <div class="grid g2" style="gap:12px">${c.sel('fro', 'template', 'Modelo deste lote', [['', 'Padrão da página (' + (FRASE_TPL.find((x) => x[0] === pg?.frase_layout_json?.template)?.[1] || '') + ')'], ...FRASE_TPL])}<div>${c.check('fr', 'ai', 'Gerar legenda com IA')}</div></div>
   ${t === 'photo_bg' && F.override.template === 'photo_bg' ? photoSlots('fro') : ''}
   ${F.ai ? c.text('fr', 'pattern', 'Estrutura da legenda (opcional)', pg?.caption_pattern || '') : ''}
   <button class="btn gold" style="margin-top:18px;width:100%" data-a="frgen">${I('wand')}Gerar cards</button></div>
   <div class="prev-box" id="pv_fr" style="align-self:start">${preview(fraseHTML(first(), cfg(), pg), 1080, 1350, 360)}</div></div>
   ${ST.fraseResults.length ? `<div class="card"><div class="row between"><h3>Cards gerados</h3><div class="row"><button class="btn sm" data-a="zipsel" data-v="${ST.fraseResults.map((p) => p.id).join(',')}">${I('zip')}Baixar todos (ZIP)</button><button class="btn sm" data-a="tgsel" data-v="${ST.fraseResults.map((p) => p.id).join(',')}">${I('send')}Enviar todos ao Telegram</button></div></div><div class="thumbs" style="margin-top:14px">${ST.fraseResults.map((p) => thumb(p)).join('')}</div></div>` : ''}`;
}

/* ============ CARROSSÉIS ============ */
export function viewCarrosseis() {
  const K = ST.car; FORM.car = K; const pg = page(K.page_id);
  ON.car = (k) => { if (['mode', 'page_id'].includes(k) || k.startsWith('slots') && k.endsWith('num_slides')) return rerender.fn(); };
  K.slots.forEach((s, i) => { FORM['slot' + i] = s; }); K.manual.forEach((s, i) => { FORM['man' + i] = s; });
  const modeTabs = [['single', 'Tema com IA'], ['batch', 'Vários temas (lote)'], ['manual', 'Escrevo eu']];
  return `<div class="card"><div class="tabs">${modeTabs.map(([k, l]) => `<button class="${K.mode === k ? 'on' : ''}" data-a="carmode" data-v="${k}">${l}</button>`).join('')}</div>
   <div class="grid g3" style="gap:12px"><div><label class="f">Identidade Visual</label><select class="in" data-o="car" data-k="page_id" data-num="1">${opts(ST.pages, K.page_id)}</select></div><div><label class="f">Salvar na pasta</label><select class="in" data-o="car" data-k="folder_id">${opts(ST.folders, K.folder_id, 'Sem pasta')}</select></div>${c.sel('car', 'template', 'Modelo', [['', 'Padrão da página'], ...CAR_TPL.filter((x) => x[0] !== 'custom_layers' || pg?.carousel_layout_json?.layers?.length)])}</div>
   ${K.mode === 'manual' ? `<label class="f">Slides (até 10)</label>${K.manual.map((s, i) => `<div class="row" style="margin-bottom:8px"><span class="mono muted" style="width:22px">${i + 1}</span><textarea class="in" rows="2" data-o="man${i}" data-k="text" placeholder="${i ? 'Texto do slide' : 'Capa: gancho forte'}">${esc(s.text)}</textarea>${s.photo ? `<img src="${fileUrl(s.photo)}" style="width:44px;height:55px;object-fit:cover;border-radius:6px">` : ''}<button class="icon-btn" title="Foto" data-a="manphoto" data-v="${i}">${I('img')}</button><button class="icon-btn" title="Remover" data-a="mandel" data-v="${i}">${I('trash')}</button></div>`).join('')}${K.manual.length < 10 ? `<button class="btn sm" data-a="manadd">${I('plus')}Adicionar slide</button>` : ''}${c.check('car', 'ai', 'Gerar legenda com IA')}`
    : `${K.slots.map((s, i) => `<div class="row" style="align-items:flex-end;gap:10px;margin-top:4px"><div class="grow">${c.area('slot' + i, 'source_text', K.mode === 'batch' ? `Tema ${i + 1}` : 'Tema, nicho ou ideia do carrossel', 'Ex.: 5 sinais de que Deus está te preparando para algo novo', 2)}</div><div style="width:130px">${c.sel('slot' + i, 'num_slides', 'Slides', [3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, n + ' slides']), true)}</div>${K.mode === 'batch' && K.slots.length > 1 ? `<button class="icon-btn" data-a="slotdel" data-v="${i}">${I('trash')}</button>` : ''}</div>`).join('')}
     ${K.mode === 'batch' ? `<button class="btn sm" style="margin-top:10px" data-a="slotadd">${I('plus')}Adicionar tema</button>` : ''}
     ${c.text('car', 'extra', 'Instrução extra (opcional)', 'Ex.: cite um versículo no slide 2; termine convidando para o app')}
     <div class="row wrap" style="gap:18px">${c.check('car', 'images', 'Criar uma foto por slide com IA')}</div>`}
   <button class="btn gold" style="margin-top:18px;width:100%" data-a="cargen">${I('wand')}Gerar carrossel</button></div>
   ${ST.carResults.length ? `<div class="card"><h3>Carrosséis gerados</h3><div class="thumbs" style="margin-top:14px">${ST.carResults.map((p) => thumb(p)).join('')}</div></div>` : ''}`;
}

/* ============ PASTAS & TELEGRAM ============ */
export function viewPastas() {
  const tab = ST.pastasTab;
  const tabs = `<div class="tabs">${[['projetos', 'Projetos e pastas'], ['telegram', 'Telegram'], ['musicas', 'Músicas para Reels']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-a="ptab" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (tab === 'telegram') return `<div class="card">${tabs}${tgCard()}</div>`;
  if (tab === 'musicas') return `<div class="card">${tabs}<div class="row between"><p class="muted">As músicas ficam neste computador e aparecem na criação de Reels (no programa e no Telegram).</p><button class="btn gold" data-a="musicadd">${I('plus')}Adicionar música</button></div>
   ${ST.music.length ? `<div class="tbl" style="margin-top:12px"><table><tbody>${ST.music.map((m) => `<tr><td>${I('music').replace('<svg', '<svg style="width:16px;vertical-align:-3px;margin-right:8px"')}${esc(m.name)}</td><td style="width:320px"><audio controls preload="none" src="${fileUrl(m.path)}" style="height:32px;width:300px"></audio></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhuma música ainda.</div>'}</div>`;
  const sel = ST.folderSel;
  const list = ST.projects.filter((p) => sel === 'all' ? true : sel === 'none' ? !p.folder_id : p.folder_id === Number(sel)).slice().reverse();
  const f = ST.folders.find((x) => x.id === Number(sel));
  const n = ST.selected.size;
  return `<div class="card">${tabs}<div style="display:grid;grid-template-columns:240px 1fr;gap:22px">
   <div class="folder-list"><a class="${sel === 'all' ? 'on' : ''}" data-a="fsel" data-v="all"><span>Todos os projetos</span><span class="muted">${ST.projects.length}</span></a><a class="${sel === 'none' ? 'on' : ''}" data-a="fsel" data-v="none"><span>Sem pasta</span><span class="muted">${ST.projects.filter((p) => !p.folder_id).length}</span></a>
   <div class="nav-sec" style="margin:14px 12px 6px">PASTAS</div>${ST.folders.map((x) => `<a class="${String(sel) === String(x.id) ? 'on' : ''}" data-a="fsel" data-v="${x.id}"><span>${I('folder').replace('<svg', '<svg style="width:15px;vertical-align:-2px;margin-right:6px"')}${esc(x.name)}</span><span class="muted">${x.count}</span></a>`).join('')}
   <button class="btn sm" style="margin-top:10px;width:100%" data-a="fnew">${I('plus')}Nova pasta</button></div>
   <div><div class="row between wrap" style="margin-bottom:14px"><div class="row wrap">${f ? `<h3>${esc(f.name)}</h3><button class="btn sm" data-a="fren">${I('edit')}Renomear</button><button class="btn sm" data-a="fdup">${I('dup')}Duplicar</button><button class="btn sm" data-a="fzip">${I('zip')}ZIP</button><button class="btn sm" data-a="ftg">${I('send')}Telegram</button><button class="btn sm danger" data-a="fdel">${I('trash')}Excluir pasta</button>` : `<h3>${sel === 'none' ? 'Sem pasta' : 'Todos os projetos'}</h3>`}</div>
   ${n ? `<div class="row"><span class="pill gold">${n} selecionado${n > 1 ? 's' : ''}</span><select class="in" style="width:170px" data-a="bmove"><option value="">Mover para…</option><option value="null">Sem pasta</option>${opts(ST.folders, '')}</select><button class="btn sm" data-a="bzip">${I('zip')}ZIP</button><button class="btn sm" data-a="btg">${I('send')}Telegram</button><button class="btn sm danger" data-a="bdel">${I('trash')}Excluir</button><button class="btn sm ghost" data-a="bclear">Limpar</button></div>` : ''}</div>
   ${list.length ? `<div class="thumbs">${list.map((p) => thumb(p, true)).join('')}</div>` : '<div class="empty">Nenhum projeto aqui. Gere frases ou carrosséis e salve nesta pasta.</div>'}</div></div></div>`;
}
function tgCard() {
  const t = ST.tg || {};
  if (!t.configured) return `<div class="grid g2"><div><h3>Conectar um bot do Telegram</h3><ol class="muted small" style="margin:10px 0 0 18px;line-height:1.9"><li>No Telegram, fale com <b>@BotFather</b> e envie <span class="mono">/newbot</span>.</li><li>Escolha um nome e copie o <b>token</b> que ele enviar.</li><li>Cole o token abaixo e conecte.</li></ol>
   <label class="f">Token do bot</label><input class="in" id="tg_tok" placeholder="123456:ABC..."><button class="btn gold" style="margin-top:14px" data-a="tgconf">${I('link')}Conectar bot</button></div>
   <div class="hint">Com o bot pareado você pode:<br>• enviar uma frase ou um print no chat e receber o card pronto;<br>• transformar o card em Reels com música;<br>• replicar para as outras páginas;<br>• receber pastas inteiras com as legendas prontas.<br><br>O bot responde enquanto a Central estiver aberta.</div></div>`;
  return `<div class="grid g2"><div><h3>Bot @${esc(t.username)}</h3><p class="sub">${t.running ? '<span class="dot live"></span>Escutando o chat' : 'Parado'}</p>
   ${t.chat_id ? `<div class="kv" style="margin-top:14px"><span>Chat pareado</span><b>${esc(t.chat_label)}</b></div>` : `<div class="hint" style="margin-top:14px">Abra o link abaixo no Telegram e toque em <b>Começar</b> para parear este computador com o seu chat.</div><div class="code" style="margin-top:10px"><span>${esc(t.pair_link)}</span><button class="btn sm" data-a="open" data-v="${esc(t.pair_link)}">${I('ext')}Abrir</button></div><button class="btn sm" style="margin-top:10px" data-a="tgrefresh">${I('refresh')}Já pareei</button>`}
   <button class="btn sm danger" style="margin-top:18px" data-a="tgdisc">Desconectar bot</button></div>
   <div class="hint"><b>Comandos no chat</b><br>Envie uma frase: vira card<br>Envie um print: leio, adapto e devolvo o card<br>/frases texto<br>/projetos: últimos 5<br>/status: resumo<br>/menu: lista de comandos</div></div>`;
}

/* ---------- miniatura de projeto ---------- */
function thumb(p, selectable) {
  const n = p.output_files_json?.length || 0;
  return `<div class="thumb"><div class="img"><img loading="lazy" src="${fileUrl(p.preview_path, p.updated_at)}"><span class="tag pill">${p.studio_type === 'frase' ? 'Frase' : `Carrossel • ${n}`}${p.reel_path ? ' • Reels' : ''}</span>${selectable ? `<input type="checkbox" class="sel" data-a="psel" data-id="${p.id}" ${ST.selected.has(p.id) ? 'checked' : ''}>` : ''}</div>
  <div class="meta"><b>${esc(p.title || '')}</b>${p.caption_error ? `<span class="small" style="color:var(--bad)">A legenda não foi gerada: ${esc(String(p.caption_error).replace(/^Gemini: /, '').slice(0, 140))}</span>` : ''}${!p.caption ? `<button class="btn sm gold" data-a="pcapai" data-id="${p.id}">${I('wand')}Gerar legenda com IA</button>` : ''}
  <div class="acts"><button class="btn sm" data-a="pedit" data-id="${p.id}">${I('edit')}Editar</button>${p.studio_type === 'frase' ? `<button class="btn sm" data-a="preel" data-id="${p.id}">${I('film')}Reels</button>` : ''}
  <button class="icon-btn" title="Copiar legenda" data-a="pcap" data-id="${p.id}">${I('copy')}</button><button class="icon-btn" title="Enviar ao Telegram" data-a="ptg" data-id="${p.id}">${I('send')}</button><button class="icon-btn" title="Baixar ZIP" data-a="pzip" data-id="${p.id}">${I('zip')}</button><button class="icon-btn" title="Mostrar arquivo" data-a="pshow" data-id="${p.id}">${I('folder')}</button><button class="icon-btn" title="Duplicar" data-a="pdup" data-id="${p.id}">${I('dup')}</button><button class="icon-btn" title="Excluir" data-a="pdel" data-id="${p.id}">${I('trash')}</button></div></div></div>`;
}

/* ---------- modais de edição ---------- */
function modal(html, cls) { closeModal(); const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.innerHTML = `<div class="modal ${cls || ''}">${html}</div>`; bg.addEventListener('mousedown', (e) => { if (e.target === bg) closeModal(); }); document.body.appendChild(bg); ST.modal = bg; return bg; }
export function closeModal() { ST.modal?.remove(); ST.modal = null; }
const proj = (id) => ST.projects.find((p) => p.id === Number(id)) || [...ST.fraseResults, ...ST.carResults].find((p) => p.id === Number(id));

function openFraseEditor(p) {
  const pg = page(p.page_id) || ST.pages[0];
  const E = { phrase: p.config_json.phrase, caption: p.caption, hashtags: p.hashtags, layout: JSON.parse(JSON.stringify(p.config_json.layout)) };
  FORM.fe = E; FORM.fel = E.layout;
  const draw = () => swapPreview('pv_fe', fraseHTML(E.phrase, E.layout, pg, p.config_json.card_index), 1080, 1350, 380);
  const body = () => `<div class="row between"><h3>Editar card de frase</h3><div class="row"><button class="btn ghost" data-a="mclose">Cancelar</button><button class="btn gold" data-a="fesave" data-id="${p.id}">${I('check')}Salvar e renderizar</button></div></div>
   <div class="grid g2" style="margin-top:10px"><div>${c.area('fe', 'phrase', 'Frase', '', 4)}${c.area('fe', 'caption', 'Legenda', '', 5)}<button class="btn sm" style="margin-top:8px" data-a="ecapai" data-id="${p.id}">${I('wand')}Gerar legenda com IA</button>${c.text('fe', 'hashtags', 'Hashtags')}${fraseControls('fel', true)}</div><div class="prev-box" id="pv_fe" style="align-self:start;position:sticky;top:0"></div></div>`;
  const m = modal(body());
  ON.fe = draw; ON.fel = (k) => { if (k === 'template') { m.querySelector('.modal').innerHTML = body(); } draw(); };
  draw();
}
function openCarEditor(p) {
  const pg = page(p.page_id) || ST.pages[0];
  const E = { title: p.title, caption: p.caption, hashtags: p.hashtags, slides: JSON.parse(JSON.stringify(p.config_json.slides)), layout: JSON.parse(JSON.stringify(p.config_json.layout)), cur: 0 };
  FORM.ce = E; FORM.cel = E.layout;
  const m = modal('');
  const strip = () => E.slides.map((s, i) => `<div class="s ${i === E.cur ? 'on' : ''}" data-a="cesel" data-v="${i}">${preview(slideHTML(s, E.layout, pg, i + 1, E.slides.length), 1080, 1350, 106)}</div>`).join('');
  const draw = () => { const s = E.slides[E.cur]; swapPreview('pv_ce', slideHTML(s, E.layout, pg, E.cur + 1, E.slides.length), 1080, 1350, 400); const st = m.querySelector('#ce_strip'); if (st) st.innerHTML = strip(); };
  const body = () => { const s = E.slides[E.cur]; FORM.ces = s; s.crop = s.crop || { x: 50, y: 50, zoom: 1 }; FORM.cec = s.crop;
    return `<div class="row between"><h3>Editar carrossel</h3><div class="row"><button class="btn ghost" data-a="mclose">Cancelar</button><button class="btn gold" data-a="cesave" data-id="${p.id}">${I('check')}Salvar e renderizar</button></div></div>
    <div class="slides-strip" id="ce_strip" style="margin:14px 0">${strip()}</div>
    <div class="row" style="margin-bottom:6px"><button class="btn sm" data-a="ceadd">${I('plus')}Slide</button><button class="btn sm" data-a="cemove" data-v="-1">← Mover</button><button class="btn sm" data-a="cemove" data-v="1">Mover →</button><button class="btn sm danger" data-a="cedel">${I('trash')}Remover slide</button></div>
    <div class="grid g2"><div><div class="tabs" style="margin-top:6px">${[['slide', `Slide ${E.cur + 1}`], ['visual', 'Visual do carrossel'], ['texto', 'Título e legenda']].map(([k, l]) => `<button class="${(E.tab || 'slide') === k ? 'on' : ''}" data-a="cetab" data-v="${k}">${l}</button>`).join('')}</div>
    ${(E.tab || 'slide') === 'slide' ? `${c.area('ces', 'text', 'Texto do slide', '', 4)}${c.sel('ces', 'template', 'Modelo deste slide', [['', 'Igual ao carrossel'], ...CAR_TPL.filter((x) => x[0] !== 'custom_layers')])}
      <label class="f">Foto</label><div class="row wrap"><button class="btn sm" data-a="ceup">${I('img')}Enviar foto</button><button class="btn sm" data-a="ceai">${I('wand')}Criar foto com IA</button>${s.photo ? '<button class="btn sm danger" data-a="cenophoto">Remover foto</button>' : ''}</div>
      ${c.text('ces', 'photo_query', 'Descrição para a foto com IA', 'ex.: woman praying at sunrise')}
      ${s.photo ? `<div class="ctl-grid">${c.range('cec', 'x', 'Enquadrar horizontal', 0, 100)}${c.range('cec', 'y', 'Enquadrar vertical', 0, 100)}${c.range('cec', 'zoom', 'Zoom', 1, 3, 0.05)}</div>` : ''}` : ''}
    ${E.tab === 'visual' ? carControls('cel') : ''}
    ${E.tab === 'texto' ? `${c.text('ce', 'title', 'Título')}${c.area('ce', 'caption', 'Legenda', '', 7)}<button class="btn sm" style="margin-top:8px" data-a="ecapai" data-id="${p.id}">${I('wand')}Gerar legenda com IA</button>${c.text('ce', 'hashtags', 'Hashtags')}` : ''}</div>
    <div class="prev-box" id="pv_ce" style="align-self:start"></div></div>`; };
  const redraw = () => { m.querySelector('.modal').innerHTML = body(); draw(); };
  ON.ces = (k) => (k === 'template' ? redraw() : draw()); ON.cec = draw; ON.cel = (k) => (k === 'template' ? redraw() : draw()); ON.ce = () => {};
  m.__ce = { E, redraw, draw, pg };
  redraw();
}
function openReel(p) {
  const R = { music: ST.music[0]?.path || '', start: 0, dur: 8, bg: p.config_json.layout?.bg_color || '#000000' };
  FORM.rl = R; ON.rl = () => {};
  modal(`<div class="row between"><h3>Transformar em Reels</h3><button class="btn ghost" data-a="mclose">Fechar</button></div>
  <p class="sub">Vídeo vertical 1080×1920 com a arte do card.</p>
  <div><label class="f">Música</label><select class="in" data-o="rl" data-k="music"><option value="">Sem música</option>${ST.music.map((m) => `<option value="${esc(m.path)}" ${R.music === m.path ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select><button class="btn sm" style="margin-top:8px" data-a="musicadd">${I('plus')}Adicionar música</button></div>
  <div class="ctl-grid">${c.range('rl', 'start', 'Começar a música em (s)', 0, 120)}${c.range('rl', 'dur', 'Duração (s)', 4, 30)}</div>${c.color('rl', 'bg', 'Cor de fundo (cards sem foto)')}
  <button class="btn gold" style="margin-top:18px;width:100%" data-a="reelgo" data-id="${p.id}">${I('film')}Gerar Reels</button>
  <div id="reel_out" style="margin-top:16px">${p.reel_path ? `<video controls src="${fileUrl(p.reel_path, p.updated_at)}" style="width:100%;max-height:420px;border-radius:12px;background:#000"></video>` : ''}</div>`, 'sm');
}

/* ---------- ações do estúdio ---------- */
async function refreshProjects() { [ST.projects, ST.folders] = await Promise.all([call('projectsList'), call('foldersList')]); const upd = (l) => l.map((x) => ST.projects.find((p) => p.id === x.id)).filter(Boolean); ST.fraseResults = upd(ST.fraseResults); ST.carResults = upd(ST.carResults); }
const ids = (v) => String(v).split(',').map(Number).filter(Boolean);

export const studioActions = {
  async pagenew() { ST.editPage = await call('pageSave', { name: 'Nova página', handle: '@' }); ST.pages = await call('pagesList'); ST.editPage = ST.pages.find((p) => p.id === ST.editPage.id); ST.idTab = 'perfil'; rerender.fn(); },
  pageedit(_, id) { ST.editPage = JSON.parse(JSON.stringify(page(id))); ST.idTab = 'perfil'; rerender.fn(); },
  pageback() { ST.editPage = null; rerender.fn(); },
  async pagesave() { await call('pageSave', ST.editPage); ST.pages = await call('pagesList'); toast('Página salva.'); },
  async pagedel(_, id) { if (!confirm('Excluir esta página? Os projetos continuam salvos.')) return; await call('pageDelete', id); ST.pages = await call('pagesList'); rerender.fn(); },
  idtab(v) { ST.idTab = v; rerender.fn(); },
  async logoup() { const [f] = await call('pickFiles', { filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] }); if (!f) return; ST.editPage.logo_path = await call('assetUpload', f, 'logo'); rerender.fn(); },
  logodel() { ST.editPage.logo_path = ''; rerender.fn(); },
  async bgadd(_, __, el) { const o = FORM[el.dataset.o]; const fs = await call('pickFiles', { multi: true, filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] }); o.bg_image_paths = o.bg_image_paths || []; for (const f of fs.slice(0, 5 - o.bg_image_paths.length)) o.bg_image_paths.push(await call('assetUpload', f, 'fundo')); if (!o.bg_image_path) o.bg_image_path = o.bg_image_paths[0]; if (ST.modal) { ON[el.dataset.o]?.('template'); } else rerender.fn(); },
  bgdel(v, __, el) { const o = FORM[el.dataset.o]; o.bg_image_paths.splice(Number(v), 1); o.bg_image_path = o.bg_image_paths[0] || ''; if (ST.modal) ON[el.dataset.o]?.('template'); else rerender.fn(); },
  async ocr(v) {
    const [f] = await call('pickFiles', { filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] }); if (!f) return;
    const r = await busy(v === 'adapt' ? 'Lendo o print e reescrevendo…' : 'Copiando o texto do print…', () => call('fraseOcr', f, ST.frases.page_id, '', false, v === 'adapt' ? 'adapt' : 'copy'));
    ST.frases.text = (ST.frases.text.trim() ? ST.frases.text.trim() + '\n---\n' : '') + r.phrase; rerender.fn();
  },
  async frgen() {
    const F = ST.frases; const ov = Object.fromEntries(Object.entries(F.override || {}).filter(([, v]) => v !== '' && v !== undefined));
    const r = await busy('Gerando os cards…', () => call('frasesGenerate', { page_id: F.page_id, folder_id: F.folder_id ? Number(F.folder_id) : null, phrases_text: F.text, use_ai_caption: F.ai, caption_pattern: F.pattern, layout_override: ov }));
    ST.fraseResults = r; await refreshProjects(); toast(`${r.length} card${r.length > 1 ? 's' : ''} pronto${r.length > 1 ? 's' : ''}.`); rerender.fn();
  },
  carmode(v) { ST.car.mode = v; if (v === 'single') ST.car.slots = ST.car.slots.slice(0, 1); rerender.fn(); },
  slotadd() { ST.car.slots.push({ source_text: '', num_slides: 7 }); rerender.fn(); },
  slotdel(v) { ST.car.slots.splice(Number(v), 1); rerender.fn(); },
  manadd() { ST.car.manual.push({ text: '' }); rerender.fn(); },
  mandel(v) { ST.car.manual.splice(Number(v), 1); if (!ST.car.manual.length) ST.car.manual.push({ text: '' }); rerender.fn(); },
  async manphoto(v) { const [f] = await call('pickFiles', { filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] }); if (!f) return; ST.car.manual[Number(v)].photo = await call('assetUpload', f, 'slide'); rerender.fn(); },
  async cargen() {
    const K = ST.car;
    const r = await busy(K.mode === 'manual' ? 'Montando o carrossel…' : 'Criando o carrossel com IA (texto e fotos)…', () => call('carouselGenerate', { page_id: K.page_id, folder_id: K.folder_id ? Number(K.folder_id) : null, mode: K.mode, slots: K.slots, manual_slides: K.manual, extra_instruction: K.extra, layout_override: K.template ? { template: K.template } : {}, use_ai_caption: K.ai, ai_images: K.images }));
    ST.carResults = r.concat(ST.carResults).slice(0, 12); await refreshProjects(); toast('Carrossel pronto.'); rerender.fn();
  },
  ptab(v) { ST.pastasTab = v; rerender.fn(); },
  fsel(v) { ST.folderSel = v; ST.selected.clear(); rerender.fn(); },
  async fnew() { const n = prompt('Nome da pasta:'); if (!n) return; await call('folderSave', { name: n }); await refreshProjects(); rerender.fn(); },
  async fren() { const f = ST.folders.find((x) => x.id === Number(ST.folderSel)); const n = prompt('Novo nome:', f.name); if (!n) return; await call('folderSave', { id: f.id, name: n }); await refreshProjects(); rerender.fn(); },
  async fdup() { await busy('Duplicando a pasta…', () => call('folderDuplicate', Number(ST.folderSel))); await refreshProjects(); rerender.fn(); },
  async fdel() { if (!confirm('Excluir a pasta? Os projetos dela ficam em "Sem pasta".')) return; await call('folderDelete', Number(ST.folderSel)); ST.folderSel = 'all'; await refreshProjects(); rerender.fn(); },
  async fzip() { const r = await busy('Montando o ZIP…', () => call('saveFolderZip', Number(ST.folderSel))); if (r) { toast('ZIP salvo.'); call('showItem', r); } },
  async ftg() { await busy('Enviando ao Telegram…', () => call('tgSendFolder', Number(ST.folderSel))); toast('Pasta enviada ao Telegram.'); },
  psel(_, id, el) { el.checked ? ST.selected.add(Number(id)) : ST.selected.delete(Number(id)); rerender.fn(); },
  bclear() { ST.selected.clear(); rerender.fn(); },
  async bmove(v) { if (!v) return; await call('projectsMove', [...ST.selected], v === 'null' ? null : Number(v)); ST.selected.clear(); await refreshProjects(); rerender.fn(); },
  async bdel() { if (!confirm(`Excluir ${ST.selected.size} projeto(s)?`)) return; await call('projectsDelete', [...ST.selected]); ST.selected.clear(); await refreshProjects(); rerender.fn(); },
  async bzip() { const r = await busy('Montando o ZIP…', () => call('saveZip', [...ST.selected], 'posts')); if (r) { toast('ZIP salvo.'); call('showItem', r); } },
  async btg() { await busy('Enviando ao Telegram…', async () => { for (const id of ST.selected) await call('tgSendProject', id); }); toast('Enviado ao Telegram.'); },
  async zipsel(v) { const r = await busy('Montando o ZIP…', () => call('saveZip', ids(v), 'posts')); if (r) { toast('ZIP salvo.'); call('showItem', r); } },
  async tgsel(v) { await busy('Enviando ao Telegram…', async () => { for (const id of ids(v)) await call('tgSendProject', id); }); toast('Enviado ao Telegram.'); },
  pedit(_, id) { const p = proj(id); p.studio_type === 'frase' ? openFraseEditor(p) : openCarEditor(p); },
  preel(_, id) { openReel(proj(id)); },
  pcap(_, id) { const p = proj(id); copy([p.caption, p.hashtags].filter(Boolean).join('\n\n')); },
  async ptg(_, id) { await busy('Enviando ao Telegram…', () => call('tgSendProject', Number(id))); toast('Enviado ao Telegram.'); },
  async pzip(_, id) { const r = await busy('Montando o ZIP…', () => call('saveZip', [Number(id)], (proj(id).title || 'post').slice(0, 40))); if (r) call('showItem', r); },
  pshow(_, id) { call('showItem', proj(id).preview_path); },
  async pdup(_, id) { await call('projectDuplicate', Number(id)); await refreshProjects(); toast('Projeto duplicado.'); rerender.fn(); },
  async pdel(_, id) { if (!confirm('Excluir este projeto?')) return; await call('projectsDelete', [Number(id)]); ST.selected.delete(Number(id)); await refreshProjects(); rerender.fn(); },
  async pcapai(_, id) { await busy('Escrevendo a legenda…', () => call('captionAI', Number(id))); await refreshProjects(); rerender.fn(); toast('Legenda pronta.'); },
  async ecapai(_, id) {
    const p = await busy('Escrevendo a legenda…', () => call('captionAI', Number(id)));
    const E = FORM.fe && ST.modal && !ST.modal.__ce ? FORM.fe : FORM.ce; E.caption = p.caption; E.hashtags = p.hashtags;
    const box = ST.modal; box.querySelector('[data-k="caption"]').value = p.caption; const h = box.querySelector('[data-k="hashtags"]'); if (h) h.value = p.hashtags;
    await refreshProjects(); toast('Legenda pronta.');
  },
  mclose() { closeModal(); },
  async fesave(_, id) { const E = FORM.fe; await busy('Renderizando…', () => call('fraseRerender', Number(id), { phrase: E.phrase, layout: E.layout, caption: E.caption, hashtags: E.hashtags })); closeModal(); await refreshProjects(); rerender.fn(); toast('Card atualizado.'); },
  cesel(v) { const ce = ST.modal.__ce; ce.E.cur = Number(v); ce.redraw(); },
  cetab(v) { const ce = ST.modal.__ce; ce.E.tab = v; ce.redraw(); },
  ceadd() { const ce = ST.modal.__ce; if (ce.E.slides.length >= 10) return toast('Máximo de 10 slides.', true); ce.E.slides.splice(ce.E.cur + 1, 0, { text: 'Novo slide' }); ce.E.cur++; ce.redraw(); },
  cedel() { const ce = ST.modal.__ce; if (ce.E.slides.length < 2) return; ce.E.slides.splice(ce.E.cur, 1); ce.E.cur = Math.max(0, ce.E.cur - 1); ce.redraw(); },
  cemove(v) { const ce = ST.modal.__ce; const a = ce.E.cur, b = a + Number(v); if (b < 0 || b >= ce.E.slides.length) return; [ce.E.slides[a], ce.E.slides[b]] = [ce.E.slides[b], ce.E.slides[a]]; ce.E.cur = b; ce.redraw(); },
  async ceup() { const ce = ST.modal.__ce; const [f] = await call('pickFiles', { filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] }); if (!f) return; const s = ce.E.slides[ce.E.cur]; s.photo = await call('assetUpload', f, 'slide'); s.crop = { x: 50, y: 50, zoom: 1 }; ce.redraw(); },
  async ceai() { const ce = ST.modal.__ce; const s = ce.E.slides[ce.E.cur]; const q = s.photo_query || s.text; const f = await busy('Criando a foto com IA…', () => call('slideImage', q, s.text, ce.pg.id)); if (!f) return toast('A IA não devolveu imagem. Tente outra descrição.', true); s.photo = f; s.crop = { x: 50, y: 50, zoom: 1 }; ce.redraw(); },
  cenophoto() { const ce = ST.modal.__ce; delete ce.E.slides[ce.E.cur].photo; ce.redraw(); },
  async cesave(_, id) { const E = ST.modal.__ce.E; const slides = E.slides.map((s) => { const x = Object.assign({}, s); if (!x.template) delete x.template; return x; }); await busy('Renderizando os slides…', () => call('carouselRender', Number(id), { slides, layout: E.layout, title: E.title, caption: E.caption, hashtags: E.hashtags })); closeModal(); await refreshProjects(); rerender.fn(); toast('Carrossel atualizado.'); },
  async musicadd() { const fs = await call('pickFiles', { multi: true, filters: [{ name: 'Áudio', extensions: ['mp3', 'm4a', 'wav', 'aac', 'ogg'] }] }); for (const f of fs) await call('musicAdd', f); ST.music = await call('musicList'); if (ST.modal && FORM.rl) { const sel = ST.modal.querySelector('[data-k="music"]'); if (sel) sel.innerHTML = '<option value="">Sem música</option>' + ST.music.map((m) => `<option value="${esc(m.path)}">${esc(m.name)}</option>`).join(''); } else rerender.fn(); },
  async reelgo(_, id) { const R = FORM.rl; const p = await busy('Gerando o vídeo…', () => call('toReel', Number(id), { audio_source: R.music || null, start_seconds: R.start, duration_seconds: R.dur, bg_color: R.bg })); await refreshProjects(); const out = $('#reel_out'); if (out) out.innerHTML = `<video controls autoplay src="${fileUrl(p.reel_path, p.updated_at)}" style="width:100%;max-height:420px;border-radius:12px;background:#000"></video><div class="row" style="margin-top:10px"><button class="btn sm" data-a="pshowreel" data-v="${esc(p.reel_path)}">${I('folder')}Mostrar arquivo</button><button class="btn sm" data-a="ptg" data-id="${p.id}">${I('send')}Enviar ao Telegram</button></div>`; },
  pshowreel(v) { call('showItem', v); },
  async tgconf() { const t = $('#tg_tok')?.value.trim(); if (!t) return; ST.tg = await busy('Conectando o bot…', () => call('tgConfigure', t)); rerender.fn(); },
  async tgrefresh() { ST.tg = await call('tgStatus'); rerender.fn(); },
  async tgdisc() { if (!confirm('Desconectar o bot do Telegram?')) return; await call('tgDisconnect'); ST.tg = await call('tgStatus'); rerender.fn(); },
};
