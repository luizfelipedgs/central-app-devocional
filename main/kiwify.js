// API oficial da Kiwify com as credenciais do próprio usuário (ficam criptografadas neste computador).
const store = require('./store');
const BASE = 'https://public-api.kiwify.com/v1/';
let token = null, tokenExp = 0;

function creds() {
  const c = { client_id: store.getSecret('kiwify_client_id'), client_secret: store.getSecret('kiwify_client_secret'), account_id: store.getSecret('kiwify_account_id') };
  if (!c.client_id || !c.client_secret || !c.account_id) throw new Error('Conecte sua conta Kiwify em Configurações.');
  return c;
}
async function auth() {
  if (token && Date.now() < tokenExp) return token;
  const c = creds();
  const r = await fetch(BASE + 'oauth/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.client_id, client_secret: c.client_secret }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error('Kiwify: ' + (d.message || d.error || 'credenciais inválidas'));
  token = d.access_token; tokenExp = Date.now() + Math.max(60, (Number(d.expires_in) || 3600) - 120) * 1000;
  return token;
}
async function get(p, q) {
  const t = await auth();
  const r = await fetch(BASE + p + (q ? '?' + new URLSearchParams(q) : ''), { headers: { Authorization: 'Bearer ' + t, 'x-kiwify-account-id': creds().account_id } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Kiwify: ' + (d.message || d.error || r.status));
  return d;
}
const ymd = (d) => new Date(d).toISOString().slice(0, 10);

async function sales(from, to) {
  // a API aceita no máximo 90 dias por consulta
  const out = []; let page = 1;
  while (page < 30) {
    const d = await get('sales', { start_date: ymd(from), end_date: ymd(to), page_size: '100', page_number: String(page) });
    const list = d.data || d.sales || [];
    out.push(...list);
    const total = d.pagination?.count ?? d.count ?? list.length;
    if (!list.length || out.length >= total) break; page++;
  }
  return out;
}
async function stats(from, to) { return get('stats', { start_date: ymd(from), end_date: ymd(to) }); }
async function connect({ client_id, client_secret, account_id }) {
  store.setSecret('kiwify_client_id', client_id.trim()); store.setSecret('kiwify_client_secret', client_secret.trim()); store.setSecret('kiwify_account_id', account_id.trim());
  token = null; await auth(); return true;
}
function disconnect() { for (const k of ['kiwify_client_id', 'kiwify_client_secret', 'kiwify_account_id']) store.setSecret(k, ''); token = null; }
const connected = () => !!(store.getSecret('kiwify_client_id') && store.getSecret('kiwify_account_id'));
module.exports = { sales, stats, connect, disconnect, connected };
