import { createClient } from '@supabase/supabase-js';
export const C = window.central;
export const TPL = window.TPL;
export const SB_URL = 'https://pyywoxymogeacabilywb.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB5eXdveHltb2dlYWNhYmlseXdiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NTE5MzksImV4cCI6MjExMzIyNzkzOX0.BueBrO6I5n9jRpSF76tjFFjd-PuUDwc2fmxmzYZzAXw';
export const SITE = 'https://www.deuseusigo.com';
export const CHECKOUT = 'https://pay.kiwify.com.br/l2lihc7';
const storage = {
  getItem: async () => (await C.call('sessionGet')) || null,
  setItem: async (_k, v) => C.call('sessionSet', v),
  removeItem: async () => C.call('sessionSet', ''),
};
export const sb = createClient(SB_URL, SB_KEY, { auth: { storage, storageKey: 'central', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

export const S = { user: null, me: null, view: 'dashboard', period: '7d', custom: null, afFilter: '', data: null, leads: null, health: null, info: {}, loading: false, lastLoad: 0 };
export const isAdmin = () => S.me?.role === 'admin' && S.me?.status === 'approved';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (q, el = document) => el.querySelector(q);
export const $$ = (q, el = document) => [...el.querySelectorAll(q)];
export const money = (c) => ((Number(c) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const num = (n) => (Number(n) || 0).toLocaleString('pt-BR');
export const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0).toLocaleString('pt-BR') + '%';
export const dt = (s) => s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
export const fileUrl = (p, t) => p ? TPL.fileUrl(p) + (t ? '?t=' + encodeURIComponent(t) : '') : '';

export function toast(msg, err) {
  const d = document.createElement('div'); d.textContent = msg; if (err) d.className = 'err';
  $('#toasts').appendChild(d); setTimeout(() => d.remove(), err ? 6000 : 3200);
}
export async function busy(label, fn) {
  const o = document.createElement('div'); o.className = 'loading-over';
  o.innerHTML = `${LOGO('#DDA53A')}<div>${esc(label)}</div>`; document.body.appendChild(o);
  try { return await fn(); } catch (e) { toast(e.message || String(e), true); throw e; } finally { o.remove(); }
}
export const call = (name, ...a) => C.call(name, ...a).catch((e) => { throw new Error(String(e.message || e).replace(/^Error invoking remote method 'call': (Error: )?/, '')); });

export const LOGO = (fill = '#12110F') => `<svg viewBox="300 260 1330 1290"><g fill="${fill}"><polygon points="613,882 784,737 784,1256 650,1527 325,1527 613,1256"/><polygon points="880,655 1052,510 1052,1256 1120,1527 810,1527 880,1256"/><polygon points="1148,428 1318,285 1318,1256 1605,1527 1297,1527 1148,1256"/></g></svg>`;
const P = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  funnel: '<path d="M3 4h18l-7 8v6l-4 2v-8z"/>', cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.4a2 2 0 0 0 2-1.5L22 7H6"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>', users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-5-6.7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', heart: '<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  k: '<path d="M4 20V4M4 12l8-8M9 9l8 11"/>', layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>', quote: '<path d="M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6"/>',
  car: '<rect x="3" y="3" width="8" height="18" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>', logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', zip: '<path d="M6 3h9l5 5v13H6z"/><path d="M12 3v2m0 2v2m0 2v2m-1 2h2v3h-2z"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>', folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  wand: '<path d="m15 4 1 3 3 1-3 1-1 3-1-3-3-1 3-1zM5 19 15 9"/>', img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>', music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V4h12"/>', ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', check: '<path d="m5 12 5 5 9-10"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.8z"/>', phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
};
export const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;

export function periodRange() {
  const now = new Date(); const start = new Date(now); start.setHours(0, 0, 0, 0);
  const d = { hoje: 0, '7d': 6, '30d': 29, '90d': 89 }[S.period];
  if (S.period === 'custom' && S.custom) return { from: new Date(S.custom.from + 'T00:00:00'), to: new Date(new Date(S.custom.to + 'T00:00:00').getTime() + 864e5) };
  start.setDate(start.getDate() - (d ?? 6));
  return { from: start, to: new Date(now.getTime() + 60e3) };
}
export async function copy(t) { await navigator.clipboard.writeText(t); toast('Copiado!'); }
