import { S, sb, C, isAdmin, esc, $, $$, I, LOGO, toast, busy, call, copy } from './core.js';
import * as M from './metrics.js';
import { intro, viewGuia, guidePending } from './guide.js';
import { ST, loadStudio, viewIdentidade, viewFrases, viewCarrosseis, viewPastas, studioActions, onFormInput, rerender, closeModal } from './studio.js';

const root = $('#root');
const NAV = [
  { k: 'guia', l: 'Comece aqui', i: 'check', guide: true },
  { sec: 'MÉTRICAS' },
  { k: 'dashboard', l: 'Dashboard', i: 'grid' },
  { k: 'origens', l: 'Origens do tráfego', i: 'globe' },
  { k: 'funil', l: 'Funil e Quiz', i: 'funnel' },
  { k: 'vendas', l: 'Vendas', i: 'cart' },
  { k: 'recuperacao', l: 'Recuperação', i: 'refresh', adm: true },
  { k: 'publico', l: 'Público e Localização', i: 'users' },
  { k: 'links', l: 'Meus links', i: 'link' },
  { k: 'kiwify', l: 'Minha Kiwify', i: 'k' },
  { sec: 'ESTÚDIO', pro: true },
  { k: 'identidade', l: 'Identidade Visual', i: 'layers' },
  { k: 'frases', l: 'Criar Frases', i: 'quote' },
  { k: 'carrosseis', l: 'Criar Carrosséis', i: 'car' },
  { k: 'pastas', l: 'Pastas e Telegram', i: 'send' },
  { sec: 'ADMINISTRAÇÃO', adm: true },
  { k: 'assinantes', l: 'Assinantes e App', i: 'heart', adm: true },
  { k: 'afiliados', l: 'Afiliados', i: 'users', adm: true },
  { k: 'servidor', l: 'Servidor', i: 'server', adm: true, badge: 'ADM' },
  { sec: 'CONTA' },
  { k: 'config', l: 'Configurações', i: 'gear' },
];
const TITLES = { guia: 'Comece aqui', origens: 'Origens do tráfego', dashboard: 'Dashboard', funil: 'Funil e Quiz', vendas: 'Vendas', recuperacao: 'Recuperação de vendas', publico: 'Público e Localização', links: 'Meus links', kiwify: 'Minha Kiwify', identidade: 'Identidade Visual', frases: 'Criar Frases', carrosseis: 'Criar Carrosséis', pastas: 'Pastas e Telegram', assinantes: 'Assinantes e App', afiliados: 'Afiliados', servidor: 'Servidor', config: 'Configurações' };
const METRIC_VIEWS = new Set(['origens', 'dashboard', 'funil', 'vendas', 'recuperacao', 'publico', 'assinantes', 'afiliados']);
const KW = { connected: false, sales: null, error: null };
let update = null;

/* ---------- splash ---------- */
const sp = $('#splash');
const hideSplash = () => { if (!sp.isConnected) return; sp.classList.add('out'); setTimeout(() => sp.remove(), 900); };
setTimeout(hideSplash, 5000); sp.addEventListener('click', hideSplash);
try { const a = new Audio('abertura.mp3'); a.volume = 0.8; setTimeout(() => a.play().catch(() => {}), 1550); } catch {}

/* ---------- autenticação ---------- */
function authView(mode) {
  const signup = mode === 'signup';
  return `<div class="auth"><div class="art"><div style="width:70px">${LOGO()}</div><div class="eyebrow">Central App Devocional</div><h1>MÉTRICAS E CONTEÚDO PARA VENDER MAIS.</h1>
  <p class="muted" style="font-size:16px;max-width:460px">Acompanhe acessos, quiz e vendas em tempo real e crie frases e carrosséis prontos para postar.</p></div>
  <div class="form"><div><h2 class="title" style="font-size:34px">${signup ? 'Quero ser afiliado' : 'Entrar'}</h2><p class="muted" style="margin:6px 0 10px">${signup ? 'Seu cadastro passa por aprovação da equipe.' : 'Use o e-mail e a senha do seu cadastro.'}</p>
  ${signup ? `<label class="f">Nome completo</label><input class="in" id="a_name"><label class="f">WhatsApp</label><input class="in" id="a_phone" placeholder="(11) 99999-9999"><label class="f">Instagram</label><input class="in" id="a_ig" placeholder="@seuperfil">` : ''}
  <label class="f">E-mail</label><input class="in" id="a_email" type="email"><label class="f">Senha</label><input class="in" id="a_pass" type="password" placeholder="${signup ? 'mínimo de 8 caracteres' : ''}">
  ${signup ? `<label class="f">E-mail da sua conta Kiwify</label><input class="in" id="a_kw" type="email" placeholder="se for diferente do e-mail acima"><label class="f">Seu código de afiliado (afid)</label><input class="in" id="a_afid" placeholder="aparece no seu link: ...?afid=SEU_CODIGO">` : ''}
  <p id="a_err" style="color:var(--bad);font-size:13px;min-height:20px;margin-top:8px"></p>
  <button class="btn gold" style="width:100%" data-a="${signup ? 'signup' : 'login'}">${signup ? 'Enviar cadastro' : 'Entrar'}</button>
  <p class="muted" style="text-align:center;margin-top:16px">${signup ? 'Já tem cadastro? <a href="#" data-a="authmode" data-v="login">Entrar</a>' : 'Ainda não tem acesso? <a href="#" data-a="authmode" data-v="signup">Cadastre-se como afiliado</a>'}</p>
  ${signup ? '' : '<p style="text-align:center;margin-top:6px"><a href="#" class="small" data-a="forgot">Esqueci minha senha</a></p>'}</div></div></div>`;
}
function pendingView() {
  const b = S.me?.status === 'blocked';
  return `<div class="auth"><div class="art"><div style="width:70px">${LOGO()}</div><h1>${b ? 'ACESSO BLOQUEADO.' : 'CADASTRO RECEBIDO!'}</h1></div><div class="form"><div>
  <p style="font-size:16px">${b ? 'Seu acesso à Central foi bloqueado. Fale com a equipe do App Devocional.' : `Olá, ${esc(S.me?.name || '')}! Seu cadastro está em análise. Assim que for aprovado, a Central abre automaticamente aqui.`}</p>
  <div class="row" style="margin-top:20px"><button class="btn" data-a="recheck">${I('refresh')}Verificar agora</button><button class="btn ghost" data-a="logout">${I('logout')}Sair</button></div></div></div></div>`;
}
async function loadMe() {
  const { data: { session } } = await sb.auth.getSession();
  S.user = session?.user || null;
  if (!S.user) { S.me = null; return; }
  const { data } = await sb.from('dash_users').select('*').eq('user_id', S.user.id).maybeSingle();
  S.me = data || { status: 'pending', email: S.user.email };
}

/* ---------- estrutura ---------- */
function shell(content) {
  const nav = NAV.filter((n) => !n.adm || isAdmin()).map((n) => n.sec ? `<div class="nav-sec ${n.adm ? 'adm' : ''}">${n.sec}${n.pro ? '<span class="pro">PRO</span>' : ''}</div>` : `<a class="${S.view === n.k ? 'on' : ''} ${n.guide ? 'guide' : ''}" data-a="go" data-v="${n.k}">${I(n.i)}${n.l}${n.guide ? (ST.loaded && guidePending() ? `<span class="badge">${guidePending()}</span>` : '') : n.badge ? `<span class="badge">${n.badge}</span>` : ''}</a>`).join('');
  const nm = S.me?.name || S.me?.email || '';
  return `${update ? `<div class="update-bar">${update.state === 'ready' ? `Nova versão ${esc(update.version || '')} pronta. <button class="btn gold sm" data-a="installupd">Reiniciar e atualizar</button>` : update.state === 'manual' ? `Nova versão ${esc(update.version || '')} disponível. <button class="btn gold sm" data-a="installupd">Baixar</button>` : `Baixando atualização ${update.percent ? update.percent + '%' : ''}…`}</div>` : ''}
  <div class="shell" style="${update ? 'height:calc(100vh - 44px)' : ''}"><aside class="side"><div class="brand">${LOGO()}<div><b>APP DEVOCIONAL</b><span>CENTRAL</span></div></div><nav class="nav">${nav}</nav>
  <div class="side-foot"><span>Status da Central</span><span><span class="dot live"></span>${navigator.onLine ? 'online' : 'offline'}</span></div></aside>
  <main class="main" id="main"><div class="topbar"><div class="left"><h2 class="title" style="font-size:26px">${TITLES[S.view]}</h2></div>
   <div class="chip-user" data-a="go" data-v="config"><div class="avatar">${esc((nm[0] || '?').toUpperCase())}</div><div><b>${esc(nm.split(' ')[0])}</b><span class="role">${isAdmin() ? 'ADM' : 'AFILIADO'}</span><small>● ${isAdmin() ? 'Acesso total' : 'Acesso de afiliado'}</small></div></div>
   ${METRIC_VIEWS.has(S.view) || S.view === 'servidor' ? `<button class="icon-btn" title="Atualizar agora" data-a="refresh">${I('refresh')}</button>` : ''}</div>
  ${METRIC_VIEWS.has(S.view) ? `<div class="filters-row">${M.filters()}</div>` : ''}
  <div class="page">${intro(S.view)}${content}</div></main></div>`;
}
function configView() {
  const st = ST.settings || {};
  return `<div class="grid g2">
  <div class="card"><h3>Minha conta</h3><div class="kv" style="margin:12px 0"><span>E-mail</span><b>${esc(S.me?.email)}</b><span>Perfil</span><b>${isAdmin() ? 'Administrador' : 'Afiliado'}</b><span>Código (afid)</span><b class="mono">${esc(S.me?.afid || '—')}</b></div>
   <label class="f">Nome</label><input class="in" id="c_name" value="${esc(S.me?.name || '')}"><label class="f">WhatsApp</label><input class="in" id="c_phone" value="${esc(S.me?.phone || '')}"><label class="f">Instagram</label><input class="in" id="c_ig" value="${esc(S.me?.instagram || '')}"><label class="f">E-mail da conta Kiwify</label><input class="in" id="c_kw" value="${esc(S.me?.kiwify_email || '')}">
   <div class="row" style="margin-top:16px"><button class="btn gold" data-a="saveprofile">Salvar</button><button class="btn" data-a="newpass">Trocar senha</button><button class="btn ghost danger" data-a="logout">${I('logout')}Sair</button></div></div>
  <div class="card"><h3>Inteligência artificial (Google Gemini)</h3><p class="sub">Usada nas legendas, leitura de prints, carrosséis e fotos. A chave fica criptografada neste computador.</p>
   <label class="f">Chave da API ${st.gemini ? '<span class="pill ok">configurada</span>' : '<span class="pill warn">não configurada</span>'}</label><input class="in" id="g_key" type="password" placeholder="${st.gemini ? '•••••••• (deixe em branco para manter)' : 'Cole a chave do Google AI Studio'}">
   <p class="small muted" style="margin-top:6px">Crie grátis em aistudio.google.com → Get API key.</p>
   <div class="ctl-grid"><div><label class="f">Modelo de texto</label><input class="in" id="g_model" value="${esc(st.gemini_model || '')}"></div><div><label class="f">Modelo de imagem</label><input class="in" id="g_img" value="${esc(st.gemini_image_model || '')}"></div></div>
   <div class="row" style="margin-top:16px"><button class="btn gold" data-a="savegemini">Salvar</button><button class="btn" data-a="testgemini">Testar</button><button class="btn ghost" data-a="open" data-v="https://aistudio.google.com/apikey">${I('ext')}Abrir AI Studio</button></div></div>
  <div class="card"><h3>Conexões</h3><div class="kv" style="margin-top:12px"><span>Kiwify (API própria)</span><b>${st.kiwify ? '<span class="pill ok">conectada</span>' : '<span class="pill">não conectada</span>'}</b><span>Telegram</span><b>${st.telegram?.chat_id ? '<span class="pill ok">pareado</span>' : st.telegram?.configured ? '<span class="pill warn">aguardando pareamento</span>' : '<span class="pill">não conectado</span>'}</b></div>
   <div class="row" style="margin-top:14px"><button class="btn sm" data-a="go" data-v="kiwify">Kiwify</button><button class="btn sm" data-a="gotg">Telegram</button></div></div>
  <div class="card"><h3>Sobre</h3><div class="kv" style="margin-top:12px"><span>Versão</span><b>${esc(S.info.version)}</b><span>Atualização</span><b>${S.info.packaged ? 'automática' : 'modo desenvolvimento'}</b><span>Dados do estúdio</span><b class="small mono">${esc(S.info.dataDir)}</b><span>Criptografia local</span><b>${st.encrypted ? 'ativa' : 'indisponível'}</b></div>
   <button class="btn sm" style="margin-top:14px" data-a="showdata">${I('folder')}Abrir pasta de dados</button></div></div>`;
}

const VIEWS = {
  guia: viewGuia, origens: M.viewOrigens, dashboard: M.viewDashboard, funil: M.viewFunil, vendas: M.viewVendas, recuperacao: M.viewRecuperacao, publico: M.viewPublico,
  assinantes: M.viewAssinantes, afiliados: M.viewAfiliados, servidor: M.viewServidor, links: M.viewLinks, kiwify: () => M.viewKiwify(KW),
  identidade: viewIdentidade, frases: viewFrases, carrosseis: viewCarrosseis, pastas: viewPastas, config: configView,
};
let authMode = 'login';
function render() {
  const sc = $('#main')?.scrollTop || 0;
  if (!S.user) { root.innerHTML = authView(authMode); return; }
  if (S.me?.status !== 'approved') { root.innerHTML = pendingView(); return; }
  if (VIEWS[S.view] && NAV.find((n) => n.k === S.view)?.adm && !isAdmin()) S.view = 'dashboard';
  let body;
  try { body = METRIC_VIEWS.has(S.view) && !S.data ? '<div class="card empty"><span class="spin"></span> Carregando métricas…</div>' : VIEWS[S.view](); }
  catch (e) { body = `<div class="card empty">Erro ao montar a tela: ${esc(e.message)}</div>`; console.error(e); }
  root.innerHTML = shell(body);
  const m = $('#main'); if (m && sc) m.scrollTop = sc;
}
rerender.fn = render;

/* ---------- navegação e carregamento ---------- */
async function go(v) {
  S.view = v; closeModal(); render(); $('#main') && ($('#main').scrollTop = 0);
  try {
    if (METRIC_VIEWS.has(v) || v === 'links') { if (v === 'afiliados') await M.loadAffList(); await M.loadMetrics(true); }
    if (v === 'servidor') { S.health = null; render(); await M.loadHealth(); }
    if (['guia', 'identidade', 'frases', 'carrosseis', 'pastas', 'config'].includes(v)) { await loadStudio(); if (['pastas', 'config', 'guia'].includes(v)) { ST.tg = await call('tgStatus'); ST.settings = await call('settingsGet'); } }
    if (v === 'guia') localStorage.setItem('guia_visto', '1');
    if (v === 'kiwify') { ST.settings = await call('settingsGet'); KW.connected = ST.settings.kiwify; if (KW.connected && !KW.sales) await loadKw(); }
  } catch (e) { toast(e.message, true); }
  if (S.view === v) render();
}
async function loadKw() {
  try { const { from, to } = (await import('./core.js')).periodRange(); KW.error = null; KW.sales = await call('kiwifySales', from.toISOString(), to.toISOString()); }
  catch (e) { KW.error = e.message; KW.sales = []; }
}

/* ---------- tempo real ---------- */
let channel = null, poll = null, rtTimer = null;
function startLive() {
  stopLive();
  const refresh = () => { clearTimeout(rtTimer); rtTimer = setTimeout(async () => { if (!METRIC_VIEWS.has(S.view) || ST.modal) return; try { await M.loadMetrics(); if (METRIC_VIEWS.has(S.view) && !document.activeElement?.matches('input,select,textarea')) render(); } catch {} }, 1200); };
  if (isAdmin()) channel = sb.channel('central-live').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'track_events' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, refresh).subscribe();
  poll = setInterval(refresh, isAdmin() ? 60e3 : 20e3);
}
function stopLive() { if (channel) sb.removeChannel(channel); channel = null; clearInterval(poll); }

/* ---------- ações ---------- */
const ACT = {
  ...studioActions,
  go: (v) => go(v),
  gotg: () => { ST.pastasTab = 'telegram'; go('pastas'); },
  authmode: (v) => { authMode = v; render(); },
  async login() {
    const email = $('#a_email').value.trim(), password = $('#a_pass').value;
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) { $('#a_err').textContent = error.message.includes('confirmed') ? 'Seu e-mail ainda não foi confirmado. Abra o e-mail de confirmação que enviamos (veja também o spam) e tente de novo.' : 'E-mail ou senha incorretos.'; return; }
    await boot();
  },
  async signup() {
    const v = (id) => $(id).value.trim();
    const email = v('#a_email'), password = $('#a_pass').value;
    if (!v('#a_name') || !email || password.length < 8) { $('#a_err').textContent = 'Preencha nome, e-mail e uma senha de pelo menos 8 caracteres.'; return; }
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name: v('#a_name'), phone: v('#a_phone'), instagram: v('#a_ig'), kiwify_email: v('#a_kw') || email, afid: v('#a_afid') } } });
    if (error) { $('#a_err').textContent = /registered|Database error|already/i.test(error.message) ? 'Esse e-mail já tem cadastro. Clique em "Entrar" e use a mesma senha. Se não lembrar, use "Esqueci minha senha".' : /rate|seconds/i.test(error.message) ? 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.' : error.message; return; }
    if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) { $('#a_err').textContent = 'Esse e-mail já tem cadastro. Clique em "Entrar" e use a mesma senha.'; return; }
    if (!data.session) { authMode = 'login'; render(); $('#a_err').textContent = ''; toast('Cadastro enviado! Abra o e-mail de confirmação que enviamos (veja também o spam) e depois entre.'); return; }
    await boot();
  },
  async forgot() { const email = $('#a_email').value.trim(); if (!email) { $('#a_err').textContent = 'Escreva seu e-mail acima.'; return; } await sb.auth.resetPasswordForEmail(email); toast('Enviamos um link para trocar a senha.'); },
  async logout() { stopLive(); await sb.auth.signOut(); S.user = null; S.me = null; S.data = null; render(); },
  async recheck() { await loadMe(); if (S.me?.status === 'approved') await boot(); else { render(); toast('Seu cadastro ainda está em análise.'); } },
  period: async (v) => { S.period = v; if (v === 'custom' && !S.custom) { const t = new Date().toISOString().slice(0, 10); S.custom = { from: t, to: t }; } await M.loadMetrics(true); render(); },
  refresh: async () => { if (S.view === 'servidor') { S.health = null; render(); await M.loadHealth(); } else await M.loadMetrics(true); render(); toast('Atualizado.'); },
  health: async () => { S.health = null; render(); await M.loadHealth(); render(); },
  copy: (v) => copy(v),
  open: (v) => call('openExternal', v),
  aff: async (v, id) => { await M.affAction(id, v); await M.loadMetrics(true); render(); },
  reloadaff: async () => { await M.loadAffList(); render(); },
  async kwconnect() { const id = $('#kw_id').value, sec = $('#kw_sec').value, acc = $('#kw_acc').value; if (!id || !sec || !acc) return toast('Preencha os três campos.', true); await busy('Conectando à Kiwify…', () => call('kiwifyConnect', { client_id: id, client_secret: sec, account_id: acc })); KW.connected = true; await loadKw(); render(); toast('Kiwify conectada.'); },
  async kwload() { await busy('Buscando vendas na Kiwify…', loadKw); render(); },
  async kwdisc() { if (!confirm('Desconectar a Kiwify deste computador?')) return; await call('kiwifyDisconnect'); KW.connected = false; KW.sales = null; render(); },
  async saveprofile() { const { error } = await sb.rpc('dash_update_profile', { p_name: $('#c_name').value, p_phone: $('#c_phone').value, p_instagram: $('#c_ig').value, p_kiwify_email: $('#c_kw').value, p_afid: null }); if (error) return toast(error.message, true); await loadMe(); render(); toast('Dados salvos.'); },
  async newpass() { const p = prompt('Nova senha (mínimo 8 caracteres):'); if (!p || p.length < 8) return; const { error } = await sb.auth.updateUser({ password: p }); error ? toast(error.message, true) : toast('Senha alterada.'); },
  async savegemini() { const k = $('#g_key').value.trim(); const o = { gemini_model: $('#g_model').value.trim(), gemini_image_model: $('#g_img').value.trim() }; if (k) o.gemini_api_key = k; await call('settingsSet', o); ST.settings = await call('settingsGet'); render(); toast('Configurações salvas.'); },
  async testgemini() { await busy('Testando o Gemini…', () => call('geminiTest')); toast('Gemini respondeu. Tudo certo!'); },
  showdata: () => call('showItem', S.info.dataDir + '/estudio.json'),
  installupd: () => call('updateInstall'),
  utmpreset: (v) => { const [a, b] = v.split('|'); M.UTM.src = a; M.UTM.medium = b; render(); },
  utmcopy: () => { localStorage.setItem('utm_usado', '1'); copy(M.utmLink()); },
};

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-a]'); if (!el || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'checkbox')) return;
  if (el.tagName === 'A') e.preventDefault();
  const fn = ACT[el.dataset.a]; if (!fn) return;
  try { await fn(el.dataset.v, el.dataset.id, el); } catch (err) { if (!String(err.message).startsWith('__')) toast(err.message || String(err), true); }
});
document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset.a === 'affilter') { S.afFilter = el.value; await M.loadMetrics(true); render(); }
  else if (el.dataset.a === 'cfrom' || el.dataset.a === 'cto') { S.custom = S.custom || {}; S.custom[el.dataset.a === 'cfrom' ? 'from' : 'to'] = el.value; if (S.custom.from && S.custom.to) { await M.loadMetrics(true); render(); } }
  else if (el.dataset.a === 'utmset') { M.UTM[el.dataset.k] = el.value; const o = $('#utm_out'); if (o) o.textContent = M.utmLink(); }
  else if (el.dataset.a === 'bmove') { try { await studioActions.bmove(el.value); } catch (err) { toast(err.message, true); } }
  else if (el.dataset.o && (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'color')) onFormInput(e);
});
document.addEventListener('input', (e) => { const el = e.target; if (el.dataset.a === 'utmset') { M.UTM[el.dataset.k] = el.value; const o = $('#utm_out'); if (o) o.textContent = M.utmLink(); return; } if (el.dataset.o && el.tagName !== 'SELECT' && el.type !== 'checkbox') onFormInput(e); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'a_pass') ACT[authMode === 'signup' ? 'signup' : 'login'](); if (e.key === 'Escape') closeModal(); });

window.central.on('update', (u) => { update = u; render(); });
window.central.on('studio-changed', async () => { if (!ST.loaded) return; ST.projects = await call('projectsList'); ST.tg = await call('tgStatus'); if (['pastas'].includes(S.view) && !ST.modal) render(); });

/* ---------- início ---------- */
async function boot() {
  if (S.info.demo) { const d = S.info.demo; S.user = { id: 'demo' }; S.me = d.me; S.data = d.data; S.leads = d.leads; S.origins = d.origins; S.affList = d.affList || []; S.health = d.health; S.view = d.view || 'dashboard'; S.demo = true; await go(S.view); return; }
  await loadMe();
  if (S.me?.status === 'approved') {
    if (isAdmin()) await M.loadAffList();
    await loadStudio().catch(() => {}); ST.settings = await call('settingsGet').catch(() => null); ST.tg = await call('tgStatus').catch(() => null);
    if (!localStorage.getItem('guia_visto')) S.view = 'guia';
    await go(S.view);
    startLive();
  } else render();
}
(async () => {
  S.info = await call('appInfo');
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') { S.user = null; render(); } });
  try { await boot(); } catch (e) { render(); toast(e.message, true); }
})();
