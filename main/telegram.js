// Bot do Telegram: pareamento, envio de posts e criação de frases direto pelo chat.
const fs = require('fs'), path = require('path');
const store = require('./store');
const S = require('./studio');
const API = (m) => `https://api.telegram.org/bot${store.getSecret('telegram_bot_token')}/${m}`;
let running = false, offset = 0, onEvent = () => {};

async function tg(method, body) {
  const r = await fetch(API(method), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  const d = await r.json(); if (!d.ok) throw new Error('Telegram: ' + (d.description || r.status)); return d.result;
}
async function tgFiles(method, fields, files) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, typeof v === 'string' ? v : JSON.stringify(v));
  for (const [k, f] of Object.entries(files)) fd.append(k, new Blob([fs.readFileSync(f)]), path.basename(f));
  const r = await fetch(API(method), { method: 'POST', body: fd });
  const d = await r.json(); if (!d.ok) throw new Error('Telegram: ' + (d.description || r.status)); return d.result;
}
const chat = () => store.getSetting('telegram_chat_id', null);
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

async function configure(token) {
  store.setSecret('telegram_bot_token', token.trim());
  const me = await tg('getMe');
  const pair = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
  store.setSetting('telegram_bot_username', me.username); store.setSetting('telegram_pair_token', pair);
  store.setSetting('telegram_chat_id', null); store.setSetting('telegram_chat_label', null);
  start();
  return status();
}
function status() {
  const u = store.getSetting('telegram_bot_username', null);
  return { configured: !!store.getSecret('telegram_bot_token'), username: u, chat_id: chat(), chat_label: store.getSetting('telegram_chat_label', null),
    pair_link: u ? `https://t.me/${u}?start=${store.getSetting('telegram_pair_token', '')}` : null, running };
}
function disconnect() { stop(); store.setSecret('telegram_bot_token', ''); for (const k of ['telegram_bot_username', 'telegram_chat_id', 'telegram_chat_label', 'telegram_pair_token']) store.setSetting(k, null); }

/* ---------- Envio ---------- */
const inlineFor = (p) => p.studio_type === 'frase' ? { inline_keyboard: [[{ text: '🎬 Transformar em Reels', callback_data: 'bot_to_reel:' + p.id }], [{ text: '🔁 Replicar para outras Páginas', callback_data: 'bot_replicate:' + p.id }]] } : undefined;
async function sendProject(id, chatId) {
  const c = chatId || chat(); if (!c) throw new Error('Pareie o Telegram primeiro.');
  const p = S.project(id); const cap = S.captionText(p);
  if (p.studio_type === 'frase') {
    await tgFiles('sendPhoto', { chat_id: String(c), caption: cut(cap, 1024), ...(inlineFor(p) ? { reply_markup: inlineFor(p) } : {}) }, { photo: p.output_files_json[0] });
    if (p.reel_path && fs.existsSync(p.reel_path)) await tgFiles('sendVideo', { chat_id: String(c), caption: cut(cap, 1024) }, { video: p.reel_path });
  } else {
    const files = p.output_files_json.filter((f) => fs.existsSync(f));
    for (let i = 0; i < files.length; i += 10) {
      const part = files.slice(i, i + 10); const media = part.map((f, k) => ({ type: 'photo', media: 'attach://f' + k }));
      const up = {}; part.forEach((f, k) => { up['f' + k] = f; });
      await tgFiles('sendMediaGroup', { chat_id: String(c), media }, up);
    }
    if (cap) await tg('sendMessage', { chat_id: c, text: cut('📝 Legenda pronta para copiar:\n\n' + cap, 4096) });
  }
}
async function sendFolder(fid) { for (const p of S.listProjects({ folder_id: fid }).reverse()) await sendProject(p.id); }

/* ---------- Recebimento ---------- */
async function fromPhrase(chatId, phrase) {
  phrase = String(phrase).replace(/==(.+?)==/g, '$1').replace(/==/g, ''); // pelo Telegram o card sai sem destaque de pincel
  const pid = store.getSetting('last_frase_page_id', null) || S.listPages()[0]?.id;
  const layout = store.getSetting('last_frase_layout_json', null);
  const [p] = await S.generateFrases({ page_id: pid, folder_id: null, phrases_text: phrase, use_ai_caption: !!store.getSecret('gemini_api_key'), layout_override: layout || undefined });
  await sendProject(p.id, chatId); onEvent('projects');
  if (!store.getSecret('gemini_api_key')) await tg('sendMessage', { chat_id: chatId, text: 'ℹ️ Para a legenda sair junto, cole a chave do Gemini em Configurações na Central.' });
  else if (p.caption_error || !p.caption) await tg('sendMessage', { chat_id: chatId, text: '⚠️ O card saiu sem legenda. Motivo: ' + String(p.caption_error || 'a IA não devolveu texto').replace(/^Gemini: /, '').slice(0, 300) });
}
async function handle(u) {
  if (u.callback_query) {
    const q = u.callback_query; const c = q.message?.chat?.id;
    if (String(c) !== String(chat())) return;
    await tg('answerCallbackQuery', { callback_query_id: q.id }).catch(() => {});
    const [cmd, a, b] = String(q.data).split(':');
    if (cmd === 'bot_to_reel') {
      const ms = S.listMusic().slice(0, 5);
      const kb = ms.map((m, i) => [{ text: '🎵 ' + cut(m.name, 40), callback_data: `bot_reel_go:${a}:${i}` }]); kb.push([{ text: 'Sem música', callback_data: `bot_reel_go:${a}:-1` }]);
      await tg('sendMessage', { chat_id: c, text: 'Escolha a música do Reels:', reply_markup: { inline_keyboard: kb } });
    } else if (cmd === 'bot_reel_go') {
      await tg('sendMessage', { chat_id: c, text: '⏳ Gerando o Reels…' });
      const m = Number(b) >= 0 ? S.listMusic()[Number(b)] : null;
      const p = await S.toReel(Number(a), { audio_source: m?.path || null, duration_seconds: 8 });
      await tgFiles('sendVideo', { chat_id: String(c), caption: cut(S.captionText(p), 1024) }, { video: p.reel_path }); onEvent('projects');
    } else if (cmd === 'bot_replicate') {
      await tg('sendMessage', { chat_id: c, text: '⏳ Replicando para as outras páginas…' });
      const list = await S.replicate(Number(a)); for (const p of list) await sendProject(p.id, c);
      if (!list.length) await tg('sendMessage', { chat_id: c, text: 'Cadastre outras páginas na Identidade Visual para replicar.' });
      onEvent('projects');
    } else if (cmd === 'send_proj') await sendProject(Number(a), c);
    return;
  }
  const m = u.message; if (!m) return;
  const c = m.chat.id; const text = (m.text || m.caption || '').trim();
  if (text.startsWith('/start')) {
    const tok = text.split(/\s+/)[1];
    if (tok && tok === store.getSetting('telegram_pair_token', '')) {
      store.setSetting('telegram_chat_id', c); store.setSetting('telegram_chat_label', [m.chat.first_name, m.chat.last_name].filter(Boolean).join(' ') || m.chat.username || String(c));
      await tg('sendMessage', { chat_id: c, text: '✅ Central App Devocional conectada!\n\nEnvie uma frase ou um print e eu devolvo o card pronto. Use /menu para ver os comandos.' }); onEvent('telegram');
    } else if (String(c) !== String(chat())) await tg('sendMessage', { chat_id: c, text: 'Use o link de pareamento que aparece no programa.' });
    return;
  }
  if (String(c) !== String(chat())) return;
  try {
    if (text === '/menu') return tg('sendMessage', { chat_id: c, text: 'Comandos:\n• Envie uma frase: vira card pronto\n• Envie um print: leio, adapto e devolvo o card\n• /frases <texto>\n• /projetos: últimos 5 projetos\n• /status: resumo do estúdio' });
    if (text === '/status') { const d = store.load(); const today = new Date().toISOString().slice(0, 10); return tg('sendMessage', { chat_id: c, text: `📊 Estúdio\nPáginas: ${d.pages.length}\nProjetos: ${d.projects.length}\nCriados hoje: ${d.projects.filter((p) => p.created_at.startsWith(today)).length}\nPastas: ${d.folders.length}` }); }
    if (text === '/projetos') { const l = S.listProjects().slice(0, 5); return tg('sendMessage', { chat_id: c, text: l.length ? 'Últimos projetos:' : 'Nenhum projeto ainda.', reply_markup: { inline_keyboard: l.map((p) => [{ text: (p.studio_type === 'frase' ? '💬 ' : '🖼️ ') + cut(p.title || '', 40), callback_data: 'send_proj:' + p.id }]) } }); }
    const photo = m.photo?.length ? m.photo[m.photo.length - 1] : (m.document && /^image\//.test(m.document.mime_type || '') ? m.document : null);
    if (photo) {
      await tg('sendMessage', { chat_id: c, text: '⏳ Copiando o texto do print e montando o card…' });
      const f = await tg('getFile', { file_id: photo.file_id });
      const r = await fetch(`https://api.telegram.org/file/bot${store.getSecret('telegram_bot_token')}/${f.file_path}`);
      const tmp = path.join(store.dir(), 'tmp', 'tg-' + Date.now() + path.extname(f.file_path || '.jpg'));
      fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
      const pid = store.getSetting('last_frase_page_id', null) || S.listPages()[0]?.id;
      const o = await S.ocrPrint(tmp, pid, '', true, 'copy'); fs.unlink(tmp, () => {});
      return fromPhrase(c, o.phrase);
    }
    const phrase = text.replace(/^\/frases\s*/, '');
    if (phrase && !phrase.startsWith('/')) { await tg('sendMessage', { chat_id: c, text: '⏳ Criando o card…' }); return fromPhrase(c, phrase); }
  } catch (e) { await tg('sendMessage', { chat_id: c, text: '⚠️ ' + e.message }).catch(() => {}); }
}
async function loop() {
  while (running) {
    try {
      const ups = await tg('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] });
      for (const u of ups) { offset = u.update_id + 1; handle(u).catch(() => {}); }
    } catch (e) { await new Promise((r) => setTimeout(r, 5000)); }
  }
}
function start() { if (running || !store.getSecret('telegram_bot_token')) return; running = true; loop(); }
function stop() { running = false; }
module.exports = { configure, status, disconnect, sendProject, sendFolder, start, stop, setListener: (f) => { onEvent = f; } };
