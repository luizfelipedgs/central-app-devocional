import { S, sb, isAdmin, esc, money, num, pct, dt, I, periodRange, call, toast, copy, SITE, CHECKOUT, SB_URL } from './core.js';

/* ---------- dados ---------- */
export async function loadMetrics(force) {
  if (S.demo) return;
  if (!S.me || S.me.status !== 'approved') return;
  if (!force && Date.now() - S.lastLoad < 1500) return;
  S.lastLoad = Date.now();
  const { from, to } = periodRange();
  const af = isAdmin() ? S.afFilter || null : null;
  const args = { p_from: from.toISOString(), p_to: to.toISOString(), p_afid: af };
  const [m, l, o] = await Promise.all([sb.rpc('dash_metrics', args), sb.rpc('dash_leads', args), sb.rpc('dash_origins', args)]);
  if (m.error) throw new Error(m.error.message);
  S.data = m.data; S.leads = l.data || []; S.origins = o.data || { sources: [], campaigns: [], referrers: [] };
}
export async function loadHealth() {
  if (S.demo) return;
  const { data, error } = await sb.functions.invoke('dash-health');
  if (error) throw new Error('Não foi possível ler a saúde do servidor.');
  S.health = data;
}

/* ---------- gráficos ---------- */
function lineChart(rows, series) {
  const W = 900, H = 240, pl = 44, pr = 16, pt = 14, pb = 28;
  if (!rows.length) return '<div class="empty">Sem dados no período.</div>';
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => Number(r[s.k]) || 0)));
  const x = (i) => pl + (rows.length === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (rows.length - 1));
  const y = (v) => pt + (H - pt - pb) * (1 - v / max);
  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t));
  let g = ticks.map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" stroke="#EFE9DE"/><text x="${pl - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#9b9285">${t}</text>`).join('');
  const step = Math.ceil(rows.length / 10);
  g += rows.map((r, i) => (i % step === 0 || i === rows.length - 1 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#9b9285">${r.d.slice(8, 10)}/${r.d.slice(5, 7)}</text>` : '')).join('');
  for (const s of series) {
    const pts = rows.map((r, i) => `${x(i)},${y(Number(r[s.k]) || 0)}`).join(' ');
    if (s.area) g += `<polygon points="${pl},${y(0)} ${pts} ${x(rows.length - 1)},${y(0)}" fill="${s.c}" opacity=".12"/>`;
    g += `<polyline points="${pts}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    g += rows.map((r, i) => `<circle cx="${x(i)}" cy="${y(Number(r[s.k]) || 0)}" r="3" fill="#fff" stroke="${s.c}" stroke-width="2"><title>${r.d}: ${r[s.k]} ${s.n}</title></circle>`).join('');
  }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${g}</svg>`;
}
const legend = (series) => `<div class="legend">${series.map((s) => `<span><i style="background:${s.c}"></i>${s.n}</span>`).join('')}</div>`;
function barList(items, label, total) {
  if (!items.length) return '<div class="empty">Sem dados no período.</div>';
  const max = Math.max(...items.map((i) => i.n), 1);
  return `<div class="bar-list">${items.map((i) => `<div class="it"><span title="${esc(i[label])}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(i[label])}</span><div class="tr"><i style="width:${(i.n / max) * 100}%"></i></div><span class="n">${num(i.n)}${total ? ` <span class="muted small">${pct(i.n, total)}</span>` : ''}</span></div>`).join('')}</div>`;
}
const objList = (o) => Object.entries(o || {}).map(([k, n]) => ({ k: k === '?' ? 'Não identificado' : k, n })).sort((a, b) => b.n - a.n);

/* ---------- filtros ---------- */
export function filters() {
  const per = [['hoje', 'Hoje'], ['7d', '7 dias'], ['30d', '30 dias'], ['90d', '90 dias'], ['custom', 'Período']];
  const affs = isAdmin() ? (S.data?.affiliates || []) : [];
  return `<div class="row wrap"><div class="seg">${per.map(([k, l]) => `<button class="${S.period === k ? 'on' : ''}" data-a="period" data-v="${k}">${l}</button>`).join('')}</div>
  ${S.period === 'custom' ? `<input type="date" class="in" style="width:150px" data-a="cfrom" value="${S.custom?.from || ''}"><input type="date" class="in" style="width:150px" data-a="cto" value="${S.custom?.to || ''}">` : ''}
  ${isAdmin() ? `<select class="in" style="width:220px" data-a="affilter"><option value="">Todos (geral)</option>${(S.affList || []).filter((u) => u.afid).map((u) => `<option value="${esc(u.afid)}" ${S.afFilter === u.afid ? 'selected' : ''}>Afiliado: ${esc(u.name || u.email)}</option>`).join('')}</select>` : ''}
  <span class="pill ok"><span class="dot live"></span>${num(S.data?.kpis?.live_now)} agora no site</span></div>`;
}

/* ---------- telas ---------- */
const STEP_NAMES = { hero: 'Abertura', gen: 'Gênero', peso: 'O que pesa', rotina: 'Tempo com Deus', vida: 'Rotina', virada: 'Tela: caminho simples', palavra: 'Tela: Lamentações', imagine: 'Tela: 21 dias', vitoria: 'Maior vitória', hora: 'Horário', compare: 'Comparação', decisao: 'Decisão', lead: 'Nome e e-mail', loading: 'Montando plano', result: 'Diagnóstico', offer: 'Oferta' };

export function viewDashboard() {
  const d = S.data; const k = d?.kpis || {};
  const h = new Date().getHours(); const hi = h < 12 ? 'BOM DIA!' : h < 18 ? 'BOA TARDE!' : 'BOA NOITE!';
  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
  const ser = [{ k: 'visitors', n: 'Visitantes', c: '#DDA53A', area: true }, { k: 'leads', n: 'Leads', c: '#8C6420' }, { k: 'sales', n: 'Vendas', c: '#12110F' }];
  const sales = (d?.recent_sales || []).filter((s) => s.kind === 'order').slice(0, 6);
  return `
  <div class="hero">${[12, 30, 64, 85].map((l, i) => `<i class="ln" style="left:${l}%;${i % 2 ? 'top:-80px' : ''}"></i>`).join('')}${[[8, 50], [22, 78], [90, 20], [80, 70], [60, 12]].map(([l, t]) => `<i class="sp" style="left:${l}%;top:${t}%"></i>`).join('')}
    <div class="eyebrow">${isAdmin() ? 'Painel do administrador' : 'Painel do afiliado'}</div><h1>APP DEVOCIONAL</h1></div>
  <div class="grid g32">
    <div class="card greet">
      <div class="eyebrow">${esc(S.me?.name?.split(' ')[0] || 'Central')} • ${esc(today)} <span class="pill gold">${isAdmin() ? 'ADM' : 'AFILIADO'}</span></div>
      <div class="big">${hi}</div>
      <p class="muted" style="margin-top:6px">No período: ${num(k.visitors)} visitantes, ${num(k.leads)} leads e ${num(k.sales)} ${k.sales === 1 ? 'venda' : 'vendas'}.</p>
      <div class="kpis">
        <div class="kpi"><div class="l">Visitantes</div><div class="v">${num(k.visitors)}</div><div class="d">landing + quiz</div></div>
        <div class="kpi"><div class="l">Leads do quiz</div><div class="v">${num(k.leads)}</div><div class="d">${pct(k.leads, k.quiz_visitors)} do quiz</div></div>
        <div class="kpi"><div class="l">Vendas</div><div class="v gold">${num(k.sales)}</div><div class="d">${pct(k.sales, k.visitors)} conversão</div></div>
        <div class="kpi"><div class="l">${isAdmin() && !S.afFilter ? 'Faturamento' : 'Vendas geradas'}</div><div class="v">${money(k.revenue_cents)}</div><div class="d">${isAdmin() && !S.afFilter ? 'comissão líquida ' + money(k.my_commission_cents) : 'sua comissão ' + money(k.my_commission_cents)}</div></div>
      </div>
    </div>
    ${isAdmin() ? `    <div class="card">
      <div class="row between"><div class="eyebrow">${I('clock').replace('<svg', '<svg style="width:15px;vertical-align:-3px;margin-right:6px"')}Recuperação</div><span class="pill">${S.period === 'hoje' ? 'HOJE' : 'PERÍODO'}</span></div>
      <div class="grid g2" style="margin-top:16px;gap:12px">
        <div class="stat"><div class="l">Carrinhos abandonados</div><div class="v">${num(k.abandoned)}</div></div>
        <div class="stat"><div class="l">Pix pendentes</div><div class="v">${num(k.pending_payment)}</div></div>
        <div class="stat"><div class="l">Recuperados</div><div class="v" style="color:var(--ok)">${num(k.recovered)}</div></div>
        <div class="stat"><div class="l">Reembolsos</div><div class="v" style="color:var(--bad)">${num(k.refunds)}</div></div>
      </div>
      <button class="btn gold" style="width:100%;margin-top:14px" data-a="go" data-v="recuperacao">${I('cart')}Abrir recuperação de vendas</button>
    </div>` : `<div class="card"><div class="eyebrow">Sua conversão</div>
      <div class="grid g2" style="margin-top:16px;gap:12px">
        <div class="stat"><div class="l">Quiz → lead</div><div class="v">${pct(k.leads, k.quiz_visitors)}</div></div>
        <div class="stat"><div class="l">Lead → checkout</div><div class="v">${pct(k.checkout_clicks, k.leads)}</div></div>
        <div class="stat"><div class="l">Checkout → venda</div><div class="v">${pct(k.sales, k.checkout_clicks)}</div></div>
        <div class="stat"><div class="l">Visitante → venda</div><div class="v" style="color:var(--ok)">${pct(k.sales, k.visitors)}</div></div>
      </div>
      <button class="btn gold" style="width:100%;margin-top:14px" data-a="go" data-v="origens">${I('globe')}Ver de onde vêm seus acessos</button></div>`}
  </div>
  <div class="card"><div class="row between"><div><h3>Visitas, leads e vendas</h3><p class="sub">Atualização em tempo real</p></div>${legend(ser)}</div>${lineChart(d?.series || [], ser)}</div>
  <div class="grid g2">
    <div class="card"><h3>Funil resumido</h3><p class="sub">Onde o visitante avança e onde ele para</p>${funnelBlock(k)}</div>
    <div class="card"><div class="row between"><h3>Últimas vendas</h3><button class="btn sm" data-a="go" data-v="vendas">Ver todas</button></div>${salesTable(sales, true)}</div>
  </div>`;
}
function funnelBlock(k) {
  const st = [['Visitaram a landing', k.landing_visitors], ['Abriram o quiz', k.quiz_visitors], ['Começaram o quiz', k.quiz_started], ['Deixaram nome e e-mail', k.leads], ['Clicaram no checkout', k.checkout_clicks], ['Compraram', k.sales]];
  const max = Math.max(1, ...st.map((s) => s[1] || 0));
  return `<div class="funnel" style="margin-top:12px">${st.map(([l, v], i) => `<div class="st"><span>${l}</span><div class="tr"><i style="width:${((v || 0) / max) * 100}%"></i><span>${num(v)}</span></div><span class="drop">${i ? (st[i - 1][1] ? `${pct(v, st[i - 1][1])} da etapa anterior` : '') : ''}</span></div>`).join('')}</div>`;
}
const STATUS = { paid: ['Paga', 'ok'], waiting_payment: ['Aguardando pagamento', 'warn'], refused: ['Recusada', 'bad'], refunded: ['Reembolsada', 'bad'], chargedback: ['Chargeback', 'bad'], abandoned: ['Carrinho abandonado', 'warn'], canceled: ['Assinatura cancelada', ''], late: ['Assinatura atrasada', 'warn'] };
const stPill = (s, rec) => rec ? '<span class="pill ok">Recuperada</span>' : `<span class="pill ${STATUS[s]?.[1] || ''}">${STATUS[s]?.[0] || esc(s || '—')}</span>`;
function salesTable(list, compact) {
  if (!list.length) return '<div class="empty">Nenhuma venda no período.</div>';
  return `<div class="tbl"><table><thead><tr><th>Cliente</th><th>Quando</th><th>Status</th>${compact ? '' : '<th>Pagamento</th><th>Origem</th>'}<th style="text-align:right">Valor</th></tr></thead><tbody>
  ${list.map((s) => `<tr><td><b>${esc(s.name || '—')}</b><div class="muted small">${esc(s.email || '')}</div></td><td>${dt(s.at)}</td><td>${stPill(s.status, s.recovered)}</td>${compact ? '' : `<td>${esc(s.method || '—')}</td><td>${s.aff_name ? 'Afiliado: ' + esc(s.aff_name) : esc(s.src || 'direto')}</td>`}<td style="text-align:right" class="mono">${s.amount_cents ? money(s.amount_cents) : '—'}</td></tr>`).join('')}</tbody></table></div>`;
}

export function viewFunil() {
  const d = S.data || {}; const k = d.kpis || {}; const q = d.quiz || [];
  const views = k.quiz_visitors || 0;
  const steps = q.map((s, i) => ({ ...s, prev: i ? q[i - 1].n : views }));
  const byQ = {}; (d.quiz_answers || []).forEach((a) => { (byQ[a.q] = byQ[a.q] || []).push(a); });
  const worst = steps.slice(1).map((s) => ({ ...s, lost: s.prev - s.n })).sort((a, b) => b.lost - a.lost)[0];
  return `<div class="grid g4">${[['Abriram o quiz', views], ['Começaram', k.quiz_started], ['Viraram lead', k.leads], ['Foram ao checkout', k.checkout_clicks]].map(([l, v]) => `<div class="stat"><div class="l">${l}</div><div class="v">${num(v)}</div></div>`).join('')}</div>
  ${worst && worst.lost > 0 ? `<div class="hint"><b>Maior perda:</b> ${num(worst.lost)} pessoas pararam ao chegar em "${esc(STEP_NAMES[worst.id] || worst.id)}" (etapa ${worst.step}).</div>` : ''}
  <div class="card"><h3>Etapa por etapa do quiz</h3><p class="sub">Quantas pessoas chegaram em cada tela e quanto caiu em relação à anterior</p>
   ${steps.length ? `<div class="funnel" style="margin-top:12px">${steps.map((s) => `<div class="st"><span>${s.step}. ${esc(STEP_NAMES[s.id] || s.id)}</span><div class="tr"><i style="width:${(s.n / Math.max(1, views)) * 100}%"></i><span>${num(s.n)}</span></div><span class="drop">${s.prev ? (s.prev - s.n > 0 ? '−' + num(s.prev - s.n) + ' (' + pct(s.prev - s.n, s.prev) + ')' : '') : ''}</span></div>`).join('')}</div>` : '<div class="empty">Nenhum acesso ao quiz no período.</div>'}</div>
  <div class="grid g2">${Object.entries(byQ).map(([qid, arr]) => { const t = arr.reduce((a, b) => a + b.n, 0); return `<div class="card"><h3>${esc(STEP_NAMES[qid] || qid)}</h3><p class="sub">${num(t)} respostas</p>${barList(arr.map((a) => ({ a: a.a, n: a.n })), 'a', t)}</div>`; }).join('') || '<div class="card empty">As respostas aparecem aqui assim que os leads começarem a responder.</div>'}</div>
  ${leadsTable()}`;
}
function leadsTable() {
  const l = S.leads || [];
  return `<div class="card"><div class="row between"><div><h3>Leads do quiz</h3><p class="sub">Até onde cada lead chegou</p></div><span class="pill">${num(l.length)} leads</span></div>
  ${l.length ? `<div class="tbl"><table><thead><tr><th>Lead</th><th>Quando</th><th>Parou em</th><th>Checkout</th><th>Comprou</th>${isAdmin() ? '<th></th>' : ''}</tr></thead><tbody>${l.map((x) => `<tr><td><b>${esc(x.name || '—')}</b><div class="muted small">${esc(x.email || '')}</div></td><td>${dt(x.at)}</td><td>${x.last_step ? 'Etapa ' + x.last_step : '—'}</td><td>${x.clicked_checkout ? '<span class="pill ok">Clicou</span>' : '<span class="pill">Não</span>'}</td><td>${x.bought ? '<span class="pill ok">Sim</span>' : '<span class="pill warn">Ainda não</span>'}</td>${isAdmin() ? `<td style="text-align:right">${!x.bought && x.email ? `<button class="btn sm" data-a="copy" data-v="${esc(x.email)}">${I('copy')}E-mail</button>` : ''}</td>` : ''}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhum lead no período.</div>'}</div>`;
}

export function viewVendas() {
  const d = S.data || {}; const k = d.kpis || {}; const list = (d.recent_sales || []).filter((s) => s.kind === 'order');
  const ser = [{ k: 'revenue_cents', n: 'Faturamento (centavos)', c: '#DDA53A', area: true }];
  const by = {}; list.forEach((s) => { by[s.status] = (by[s.status] || 0) + 1; });
  return `<div class="grid g4">
    <div class="stat"><div class="l">Vendas pagas</div><div class="v">${num(k.sales)}</div></div>
    <div class="stat"><div class="l">Faturamento</div><div class="v">${money(k.revenue_cents)}</div></div>
    <div class="stat"><div class="l">${isAdmin() && !S.afFilter ? 'Comissão líquida' : 'Sua comissão'}</div><div class="v">${money(k.my_commission_cents)}</div></div>
    <div class="stat"><div class="l">Ticket médio</div><div class="v">${money(k.sales ? k.revenue_cents / k.sales : 0)}</div></div></div>
  <div class="card"><h3>Faturamento por dia</h3>${lineChart((d.series || []).map((r) => ({ ...r, revenue_cents: Math.round(r.revenue_cents / 100) })), [{ k: 'revenue_cents', n: 'R$', c: '#DDA53A', area: true }])}</div>
  <div class="card"><div class="row between"><h3>Pedidos</h3><div class="row wrap">${Object.entries(by).map(([s, n]) => `${stPill(s)} <b class="mono">${n}</b>`).join('&nbsp;&nbsp;')}</div></div>${salesTable(list)}</div>`;
}

export function viewRecuperacao() {
  const d = S.data || {}; const all = d.recent_sales || [];
  const groups = [['abandoned', 'Carrinhos abandonados', 'Pessoas que abriram o checkout e não finalizaram'], ['waiting_payment', 'Pix gerado e não pago', 'Pagamento iniciado e ainda pendente'], ['refused', 'Pagamentos recusados', 'Cartão recusado: vale oferecer o Pix'], ['late', 'Assinaturas atrasadas', 'Renovação não paga (3 dias de carência)']];
  const leadsNoBuy = (S.leads || []).filter((l) => !l.bought);
  const wa = (p) => p ? 'https://wa.me/' + String(p).replace(/\D/g, '').replace(/^(?!55)/, '55') : null;
  const row = (s) => `<tr><td><b>${esc(s.name || '—')}</b><div class="muted small">${esc(s.email || '')}${s.phone ? ' • ' + esc(s.phone) : ''}</div></td><td>${dt(s.at)}</td><td>${s.aff_name ? esc(s.aff_name) : esc(s.src || 'direto')}</td><td>${stPill(s.status, s.recovered)}</td><td style="text-align:right;white-space:nowrap">${isAdmin() ? `${s.phone ? `<button class="btn sm" data-a="open" data-v="${esc(wa(s.phone))}">${I('wa')}WhatsApp</button>` : ''} ${s.email ? `<button class="btn sm" data-a="copy" data-v="${esc(s.email)}">${I('copy')}E-mail</button>` : ''} ${s.checkout_link ? `<button class="btn sm" data-a="copy" data-v="${esc(s.checkout_link)}">${I('link')}Link</button>` : ''}` : ''}</td></tr>`;
  return `<div class="grid g4">${groups.map(([s, l]) => `<div class="stat"><div class="l">${l}</div><div class="v">${num(all.filter((x) => x.status === s && !x.recovered).length)}</div></div>`).join('')}</div>
  <div class="hint">Quem comprar depois de abandonar o carrinho ou gerar Pix aparece como <b>Recuperada</b> automaticamente. ${isAdmin() ? '' : 'Os contatos aparecem mascarados para proteger os dados dos clientes (LGPD); a equipe do App Devocional faz o contato de recuperação.'}</div>
  ${groups.map(([s, l, sub]) => { const list = all.filter((x) => x.status === s); return `<div class="card"><div class="row between"><div><h3>${l}</h3><p class="sub">${sub}</p></div><span class="pill">${list.length}</span></div>${list.length ? `<div class="tbl"><table><thead><tr><th>Cliente</th><th>Quando</th><th>Origem</th><th>Status</th><th></th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>` : '<div class="empty">Nada por aqui no período.</div>'}</div>`; }).join('')}
  <div class="card"><div class="row between"><div><h3>Leads do quiz que ainda não compraram</h3><p class="sub">Deixaram nome e e-mail no quiz</p></div><span class="pill">${leadsNoBuy.length}</span></div>
  ${leadsNoBuy.length ? `<div class="tbl"><table><thead><tr><th>Lead</th><th>Quando</th><th>Checkout</th><th></th></tr></thead><tbody>${leadsNoBuy.map((x) => `<tr><td><b>${esc(x.name || '—')}</b><div class="muted small">${esc(x.email || '')}</div></td><td>${dt(x.at)}</td><td>${x.clicked_checkout ? '<span class="pill warn">Clicou e não comprou</span>' : '<span class="pill">Não chegou ao checkout</span>'}</td><td style="text-align:right">${isAdmin() && x.email ? `<button class="btn sm" data-a="copy" data-v="${esc(x.email)}">${I('copy')}E-mail</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhum lead pendente.</div>'}</div>`;
}

const UF = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
export function viewPublico() {
  const d = S.data || {}; const tot = d.kpis?.visitors || 0;
  const dev = objList(d.devices).map((x) => ({ ...x, k: { mobile: 'Celular', desktop: 'Computador', tablet: 'Tablet' }[x.k] || x.k }));
  return `<div class="grid g3">
   <div class="card"><h3>Dispositivos</h3>${barList(dev, 'k', tot)}</div>
   <div class="card"><h3>Sistema</h3>${barList(objList(d.os), 'k', tot)}</div>
   <div class="card"><h3>Navegador</h3>${barList(objList(d.browsers), 'k', tot)}</div></div>
  <div class="grid g2">
   <div class="card"><h3>Estados</h3><p class="sub">Localização aproximada pelo IP</p>${barList((d.regions || []).map((r) => ({ r: UF[r.region] || (r.region === '?' ? 'Não identificado' : r.region), n: r.n })), 'r', tot)}</div>
   <div class="card"><h3>Cidades</h3>${barList((d.cities || []).map((c) => ({ c: c.city === '?' ? 'Não identificada' : `${c.city}${c.region ? ' - ' + c.region : ''}`, n: c.n })), 'c', tot)}</div></div>
  <div class="grid g2">
   <div class="card"><div class="row between"><h3>Origem do tráfego</h3><button class="btn sm" data-a="go" data-v="origens">Ver detalhado</button></div>${barList(((S.origins || {}).sources || []).filter((x) => x.visitors).map((x) => ({ k: srcLabel(x.src), n: x.visitors })), 'k', tot)}</div>
   <div class="card"><h3>Páginas</h3>${barList(objList(d.pages).map((x) => ({ ...x, k: { landing: 'Landing', quiz: 'Quiz', bemvindo: 'Obrigado (/bemvindo)', app: 'App' }[x.k] || x.k })), 'k')}</div></div>`;
}

export function viewAssinantes() {
  const s = S.data?.subs || {}; const a = S.data?.app || {};
  return `<div class="grid g4">
    <div class="stat"><div class="l">Assinantes ativos</div><div class="v" style="color:var(--ok)">${num(s.active)}</div></div>
    <div class="stat"><div class="l">MRR estimado</div><div class="v">${money((s.active || 0) * 2790)}</div></div>
    <div class="stat"><div class="l">Atrasados</div><div class="v" style="color:var(--warn)">${num(s.late)}</div></div>
    <div class="stat"><div class="l">Cancelados</div><div class="v">${num(s.canceled)}</div></div></div>
  <div class="grid g4">
    <div class="stat"><div class="l">Novos no período</div><div class="v">${num(s.new_in_period)}</div></div>
    <div class="stat"><div class="l">Reembolso/chargeback</div><div class="v" style="color:var(--bad)">${num(s.refunded)}</div></div>
    <div class="stat"><div class="l">Abriram o app (período)</div><div class="v">${num(a.opens)}</div></div>
    <div class="stat"><div class="l">Notificações ativas</div><div class="v">${num(a.push_active)}</div></div></div>
  <div class="card"><h3>Uso do app</h3><p class="sub">Pessoas que abriram o /app no período, e quantas usam o app instalado na tela inicial</p>
   ${barList([{ k: 'Abriram pelo navegador', n: Math.max(0, (a.opens || 0) - (a.installed || 0)) }, { k: 'Abriram pelo app instalado', n: a.installed || 0 }], 'k', a.opens)}</div>`;
}

export function viewAfiliados() {
  const rank = S.data?.affiliates || []; const users = S.affList || [];
  const pend = users.filter((u) => u.status === 'pending');
  const card = (u) => `<tr><td><b>${esc(u.name || '—')}</b><div class="muted small">${esc(u.email)}</div></td><td>${esc(u.phone || '—')}<div class="muted small">${esc(u.instagram || '')}</div></td><td><input class="in" style="width:150px" value="${esc(u.afid || '')}" data-afid="${u.user_id}" placeholder="código"></td><td class="small">${esc(u.kiwify_email || '—')}</td><td>${u.status === 'approved' ? '<span class="pill ok">Aprovado</span>' : u.status === 'pending' ? '<span class="pill warn">Pendente</span>' : '<span class="pill bad">Bloqueado</span>'} ${u.role === 'admin' ? '<span class="pill gold">ADM</span>' : ''}</td>
    <td style="text-align:right;white-space:nowrap">${u.status !== 'approved' ? `<button class="btn sm gold" data-a="aff" data-v="approved" data-id="${u.user_id}">${I('check')}Aprovar</button>` : ''} ${u.status !== 'blocked' && u.user_id !== S.me.user_id ? `<button class="btn sm danger" data-a="aff" data-v="blocked" data-id="${u.user_id}">Bloquear</button>` : ''} <button class="btn sm" data-a="aff" data-v="" data-id="${u.user_id}">Salvar código</button></td></tr>`;
  return `${pend.length ? `<div class="hint"><b>${pend.length} ${pend.length === 1 ? 'afiliado aguarda' : 'afiliados aguardam'} aprovação.</b> Confira o código de afiliado (o mesmo do link da Kiwify, depois de <span class="mono">?afid=</span>) antes de aprovar.</div>` : ''}
  <div class="card"><h3>Ranking de afiliados</h3><p class="sub">No período selecionado</p>
  ${rank.length ? `<div class="tbl"><table><thead><tr><th>#</th><th>Afiliado</th><th>Visitantes</th><th>Leads</th><th>Vendas</th><th style="text-align:right">Faturamento</th></tr></thead><tbody>${rank.map((a, i) => `<tr><td class="mono">${i + 1}</td><td><b>${esc(a.name)}</b><div class="muted small mono">${esc(a.afid || '')}</div></td><td>${num(a.visitors)}</td><td>${num(a.leads)}</td><td>${num(a.sales)}</td><td class="mono" style="text-align:right">${money(a.revenue_cents)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhum afiliado aprovado ainda.</div>'}</div>
  <div class="card"><div class="row between"><h3>Cadastros</h3><button class="btn sm" data-a="reloadaff">${I('refresh')}Atualizar</button></div>
  ${users.length ? `<div class="tbl"><table><thead><tr><th>Nome</th><th>Contato</th><th>Código (afid)</th><th>E-mail Kiwify</th><th>Status</th><th></th></tr></thead><tbody>${users.map(card).join('')}</tbody></table></div>` : '<div class="empty">Nenhum cadastro.</div>'}</div>`;
}
export async function loadAffList() {
  if (S.demo) return;
  if (!isAdmin()) return;
  const { data } = await sb.from('dash_users').select('*').order('created_at', { ascending: false });
  S.affList = data || [];
}
export async function affAction(id, status) {
  const afid = document.querySelector(`[data-afid="${id}"]`)?.value || null;
  const { error } = await sb.rpc('dash_admin_update', { p_user: id, p_status: status || null, p_role: null, p_afid: afid });
  if (error) throw new Error(error.message.includes('unique') ? 'Esse código já está em uso por outro afiliado.' : error.message);
  toast(status === 'approved' ? 'Afiliado aprovado.' : status === 'blocked' ? 'Afiliado bloqueado.' : 'Código salvo.');
  await loadAffList();
}

export function viewServidor() {
  const h = S.health;
  if (!h) return '<div class="card empty"><span class="spin"></span> Consultando o servidor…</div>';
  const ping = (n, p) => `<div class="stat"><div class="l">${n} <span class="pill ${p.ok ? 'ok' : 'bad'}">${p.ok ? 'no ar' : 'fora do ar'}</span></div><div class="v">${p.ms} ms</div><div class="muted small">HTTP ${p.status}</div></div>`;
  const db = h.db || {};
  return `<div class="row between"><p class="muted small">Verificado em ${dt(h.checked_at)}</p><button class="btn sm" data-a="health">${I('refresh')}Verificar agora</button></div>
  <div class="grid g3">${ping('Landing', h.pings.site)}${ping('Quiz', h.pings.quiz)}${ping('App', h.pings.app)}</div>
  <div class="grid g2">
   <div class="card"><h3>Banco de dados (Supabase)</h3><div class="kv" style="margin-top:12px"><span>Tamanho</span><b>${esc(db.db_size || '—')} <span class="muted small">de 500 MB no plano grátis</span></b>
   ${Object.entries(db.rows || {}).map(([k, v]) => `<span>${esc(k)}</span><b class="mono">${num(v)}</b>`).join('')}
   <span>Último webhook Kiwify</span><b>${dt(db.last_webhook)}</b><span>Último evento do site</span><b>${dt(db.last_event)}</b></div></div>
   <div class="card"><h3>Lembretes automáticos (cron)</h3><p class="sub">Job lembretes-push, a cada 5 minutos</p>
   <div class="tbl"><table><tbody>${(db.cron || []).map((c) => `<tr><td>${dt(c.start)}</td><td>${esc(c.job || '')}</td><td>${c.status === 'succeeded' ? '<span class="pill ok">ok</span>' : `<span class="pill bad">${esc(c.status)}</span>`}</td></tr>`).join('') || '<tr><td class="empty">Sem execuções</td></tr>'}</tbody></table></div></div></div>
  <div class="card"><h3>Hospedagem (Vercel)</h3>${Array.isArray(h.vercel) ? `<div class="tbl"><table><tbody>${h.vercel.map((v) => `<tr><td>${dt(v.created)}</td><td>${esc(v.msg)}</td><td><span class="pill ${v.state === 'READY' ? 'ok' : 'warn'}">${esc(v.state)}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="sub" style="margin-top:8px">Para ver os deploys aqui, crie um token na Vercel (Account Settings → Tokens) e cadastre como segredo <span class="mono">VERCEL_TOKEN</span> nas Edge Functions do Supabase.</p>'}</div>`;
}

export function viewLinks() {
  const af = S.me?.afid;
  const l = (u) => af ? u + (u.includes('?') ? '&' : '?') + 'afid=' + encodeURIComponent(af) : u;
  const links = [['Landing (leads frios)', l(SITE + '/')], ['Quiz (leads quentes, bio e direct)', l(SITE + '/quiz/')], ['Checkout direto', l(CHECKOUT)]];
  if (isAdmin() && !af) return `<div class="card"><h3>Links oficiais</h3><p class="sub">Links sem código de afiliado, para as suas páginas.</p>${links.map(([n, u]) => `<label class="f">${n}</label><div class="code"><span>${esc(u)}</span><button class="btn sm" data-a="copy" data-v="${esc(u)}">${I('copy')}Copiar</button></div>`).join('')}</div>${utmBuilder()}`;
  return `<div class="card"><h3>Seus links</h3><p class="sub">Os links oficiais ficam no produto da Kiwify, na sua área de afiliado. Eles já levam o seu código e todas as métricas aparecem aqui.</p>
   <div class="kv" style="margin:16px 0"><span>Seu código</span><b class="mono">${esc(af || 'ainda não definido')}</b><span>E-mail Kiwify</span><b>${esc(S.me?.kiwify_email || '—')}</b></div>
   ${af ? links.map(([n, u]) => `<label class="f">${n}</label><div class="code"><span>${esc(u)}</span><button class="btn sm" data-a="copy" data-v="${esc(u)}">${I('copy')}Copiar</button></div>`).join('') : '<div class="hint">Seu código é definido na aprovação. Ele é o valor que aparece depois de <span class="mono">afid=</span> no seu link de afiliado da Kiwify.</div>'}
   <div class="hint" style="margin-top:16px">O link do <b>checkout direto</b> registra só as vendas. Para ver acessos e o caminho no quiz, divulgue o link da landing ou do quiz.</div></div>${utmBuilder()}`;
}

export function viewKiwify(k) {
  if (!k.connected) return `<div class="card"><h3>Conectar minha conta Kiwify</h3><p class="sub">Use a API da sua conta para ver suas vendas direto da Kiwify. As chaves ficam criptografadas só neste computador.</p>
   <ol class="small muted" style="margin:12px 0 0 18px;line-height:1.9"><li>Na Kiwify, abra <b>Apps → API</b> e crie uma chave.</li><li>Copie o <b>Client ID</b>, o <b>Client Secret</b> e o <b>Account ID</b>.</li><li>Cole abaixo e conecte.</li></ol>
   <div class="grid g3" style="gap:12px"><div><label class="f">Client ID</label><input class="in" id="kw_id"></div><div><label class="f">Client Secret</label><input class="in" id="kw_sec" type="password"></div><div><label class="f">Account ID</label><input class="in" id="kw_acc"></div></div>
   <button class="btn gold" style="margin-top:16px" data-a="kwconnect">${I('link')}Conectar</button></div>`;
  const list = k.sales || [];
  const paid = list.filter((s) => ['paid', 'approved'].includes(String(s.status).toLowerCase()));
  const val = (s) => Number(s.net_amount ?? s.affiliate_commission ?? s.commission ?? s.product_base_price ?? 0);
  return `<div class="row between"><p class="muted small">Dados direto da API da sua conta Kiwify</p><div class="row"><button class="btn sm" data-a="kwload">${I('refresh')}Atualizar</button><button class="btn sm danger" data-a="kwdisc">Desconectar</button></div></div>
  ${k.error ? `<div class="hint">${esc(k.error)}</div>` : ''}
  <div class="grid g3"><div class="stat"><div class="l">Pedidos no período</div><div class="v">${num(list.length)}</div></div><div class="stat"><div class="l">Pagos</div><div class="v">${num(paid.length)}</div></div><div class="stat"><div class="l">Valor líquido (pagos)</div><div class="v">${money(paid.reduce((a, s) => a + val(s), 0))}</div></div></div>
  <div class="card"><h3>Pedidos</h3>${list.length ? `<div class="tbl"><table><thead><tr><th>Cliente</th><th>Data</th><th>Produto</th><th>Status</th><th>Pagamento</th><th style="text-align:right">Valor</th></tr></thead><tbody>${list.map((s) => `<tr><td>${esc(s.customer?.name || s.customer?.full_name || '—')}</td><td>${dt(s.created_at)}</td><td>${esc(s.product?.name || '')}</td><td>${esc(s.status)}</td><td>${esc(s.payment_method || '')}</td><td class="mono" style="text-align:right">${money(val(s))}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhum pedido no período.</div>'}</div>`;
}

/* ---------- origens do tráfego ---------- */
export const SRC = {
  instagram: ['Instagram', '#E1306C', 'IG'], whatsapp: ['WhatsApp', '#25D366', 'WA'], facebook: ['Facebook', '#1877F2', 'FB'], google: ['Google', '#4285F4', 'G'],
  tiktok: ['TikTok', '#111111', 'TT'], youtube: ['YouTube', '#FF0000', 'YT'], telegram: ['Telegram', '#229ED9', 'TG'], email: ['E-mail', '#8C6420', '@'],
  direto: ['Direto ou desconhecido', '#6E675D', '→'], kiwify: ['Kiwify', '#00A86B', 'K'], x: ['X (Twitter)', '#000000', 'X'], busca: ['Outros buscadores', '#555555', 'B'],
};
export const srcLabel = (k) => (SRC[k] ? SRC[k][0] : k);
export const srcIcon = (k) => { const s = SRC[k] || [k, '#9b9285', String(k || '?').slice(0, 2).toUpperCase()]; return `<span class="src-ic" style="background:${s[1]}">${esc(s[2])}</span>`; };
export function viewOrigens() {
  const o = S.origins || { sources: [], campaigns: [], referrers: [] }; const src = o.sources || [];
  const tot = src.reduce((a, b) => a + b.visitors, 0); const sales = src.reduce((a, b) => a + b.sales, 0);
  const top = src[0];
  const best = src.filter((x) => x.visitors >= 5).map((x) => ({ ...x, cv: x.sales / x.visitors })).sort((a, b) => b.cv - a.cv)[0];
  return `<div class="grid g4">
    <div class="stat"><div class="l">Visitantes no período</div><div class="v">${num(tot)}</div></div>
    <div class="stat"><div class="l">Fontes diferentes</div><div class="v">${num(src.filter((x) => x.visitors).length)}</div></div>
    <div class="stat"><div class="l">Maior fonte</div><div class="v" style="font-size:20px;font-family:var(--body)">${top ? srcIcon(top.src) + esc(srcLabel(top.src)) : '—'}</div><div class="muted small">${top ? pct(top.visitors, tot) + ' dos acessos' : ''}</div></div>
    <div class="stat"><div class="l">Fonte que mais converte</div><div class="v" style="font-size:20px;font-family:var(--body)">${best ? srcIcon(best.src) + esc(srcLabel(best.src)) : '—'}</div><div class="muted small">${best ? pct(best.sales, best.visitors) + ' viram venda' : 'aparece com 5+ visitantes'}</div></div></div>
  <div class="card"><h3>Acessos por fonte</h3><p class="sub">Cada visitante conta uma vez, pela fonte do primeiro acesso no período</p>
   ${src.length ? barList(src.filter((x) => x.visitors).map((x) => ({ k: srcLabel(x.src), n: x.visitors })), 'k', tot) : '<div class="empty">Sem acessos no período.</div>'}</div>
  <div class="card"><h3>Caminho completo de cada fonte</h3><p class="sub">Do primeiro acesso até a venda</p>
   ${src.length ? `<div class="tbl"><table><thead><tr><th>Fonte</th><th>Visitantes</th><th>Landing</th><th>Quiz</th><th>Começaram</th><th>Leads</th><th>Checkout</th><th>Vendas</th><th>Conversão</th><th style="text-align:right">Faturamento</th></tr></thead><tbody>
   ${src.map((x) => `<tr><td style="white-space:nowrap">${srcIcon(x.src)}<b>${esc(srcLabel(x.src))}</b></td><td class="mono"><b>${num(x.visitors)}</b> <span class="muted small">${pct(x.visitors, tot)}</span></td><td class="mono">${num(x.landing)}</td><td class="mono">${num(x.quiz)}</td><td class="mono">${num(x.started)}</td><td class="mono">${num(x.leads)}</td><td class="mono">${num(x.checkout)}</td><td class="mono"><b>${num(x.sales)}</b></td><td class="mono">${x.visitors ? pct(x.sales, x.visitors) : '—'}</td><td class="mono" style="text-align:right">${money(x.revenue_cents)}</td></tr>`).join('')}
   <tr><td><b>Total</b></td><td class="mono"><b>${num(tot)}</b></td><td colspan="5"></td><td class="mono"><b>${num(sales)}</b></td><td class="mono">${pct(sales, tot)}</td><td class="mono" style="text-align:right"><b>${money(src.reduce((a, b) => a + b.revenue_cents, 0))}</b></td></tr></tbody></table></div>` : '<div class="empty">Sem acessos no período.</div>'}</div>
  <div class="grid g2">
   <div class="card"><h3>Campanhas e posicionamentos (UTM)</h3><p class="sub">Detalha bio, stories, direct, anúncios… quando o link tem UTM</p>
    ${(o.campaigns || []).length ? `<div class="tbl"><table><thead><tr><th>Fonte</th><th>Meio</th><th>Campanha</th><th>Visitantes</th><th>Leads</th><th>Checkout</th></tr></thead><tbody>${o.campaigns.map((c) => `<tr><td>${esc(srcLabel(c.src))}</td><td>${esc(c.medium)}</td><td>${esc(c.campaign)}</td><td class="mono">${num(c.visitors)}</td><td class="mono">${num(c.leads)}</td><td class="mono">${num(c.checkout)}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="hint">Ainda não chegaram acessos com UTM. Use o <b>Gerador de links</b> em <a href="#" data-a="go" data-v="links">Meus links</a> para criar um link para cada lugar (bio, stories, direct, WhatsApp) e ver aqui qual traz mais vendas.</div>`}</div>
   <div class="card"><h3>Sites de origem</h3><p class="sub">Endereço de onde o visitante clicou</p>${barList((o.referrers || []).map((r) => ({ r: r.ref, n: r.n })), 'r')}</div></div>
  <div class="hint"><b>Como a fonte é identificada:</b> primeiro pela UTM do link (<span class="mono">utm_source</span>); sem UTM, pelo site de onde a pessoa veio; sem site, pelo navegador interno do Instagram ou do Facebook. O que sobra fica como "Direto ou desconhecido" (link digitado, colado no navegador ou aberto por apps que escondem a origem, como o WhatsApp). As vendas são ligadas à fonte pelo e-mail do quiz ou pela UTM que segue até o checkout.</div>`;
}

/* ---------- gerador de links com UTM ---------- */
export const UTM = { base: 'quiz', src: 'instagram', medium: 'bio', campaign: '' };
const PRESETS = [['instagram', 'bio', 'Bio do Instagram'], ['instagram', 'stories', 'Stories'], ['instagram', 'direct', 'Direct / automação'], ['instagram', 'reels', 'Legenda de Reels'], ['whatsapp', 'status', 'Status do WhatsApp'], ['whatsapp', 'grupo', 'Grupo de WhatsApp'], ['tiktok', 'bio', 'Bio do TikTok'], ['youtube', 'descricao', 'Descrição do YouTube'], ['facebook', 'anuncio', 'Anúncio Meta']];
export function utmLink() {
  const af = S.me?.afid;
  const base = { landing: SITE + '/', quiz: SITE + '/quiz/', checkout: CHECKOUT }[UTM.base];
  const q = new URLSearchParams(); if (af) q.set('afid', af);
  if (UTM.src) q.set('utm_source', UTM.src.trim().toLowerCase()); if (UTM.medium) q.set('utm_medium', UTM.medium.trim().toLowerCase()); if (UTM.campaign) q.set('utm_campaign', UTM.campaign.trim().toLowerCase().replace(/\s+/g, '-'));
  return base + '?' + q.toString();
}
export function utmBuilder() {
  return `<div class="card"><h3>Gerador de links com UTM</h3><p class="sub">Crie um link diferente para cada lugar onde você divulga. Na tela Origens você vê quantos acessos, leads e vendas vieram de cada um.</p>
   <label class="f">Atalhos</label><div class="row wrap">${PRESETS.map(([s, m, l]) => `<button class="btn sm ${UTM.src === s && UTM.medium === m ? 'gold' : ''}" data-a="utmpreset" data-v="${s}|${m}">${esc(l)}</button>`).join('')}</div>
   <div class="grid g4" style="gap:12px"><div><label class="f">Página</label><select class="in" data-a="utmset" data-k="base"><option value="quiz" ${UTM.base === 'quiz' ? 'selected' : ''}>Quiz (leads quentes)</option><option value="landing" ${UTM.base === 'landing' ? 'selected' : ''}>Landing (leads frios)</option><option value="checkout" ${UTM.base === 'checkout' ? 'selected' : ''}>Checkout direto</option></select></div>
   <div><label class="f">Fonte (utm_source)</label><input class="in" data-a="utmset" data-k="src" value="${esc(UTM.src)}"></div><div><label class="f">Meio (utm_medium)</label><input class="in" data-a="utmset" data-k="medium" value="${esc(UTM.medium)}"></div><div><label class="f">Campanha (opcional)</label><input class="in" data-a="utmset" data-k="campaign" value="${esc(UTM.campaign)}" placeholder="ex.: natal"></div></div>
   <label class="f">Seu link</label><div class="code"><span id="utm_out">${esc(utmLink())}</span><button class="btn sm gold" data-a="utmcopy">${I('copy')}Copiar</button></div></div>`;
}
