import { S, isAdmin, esc, I, SITE } from './core.js';
import { ST } from './studio.js';

/* textos de apoio no topo de cada tela */
export const INTRO = {
  dashboard: ['grid', 'Visão geral do período', 'Visitantes, leads, vendas e recuperação em um só lugar. Os números se atualizam sozinhos quando alguém acessa o site ou compra.'],
  origens: ['globe', 'De onde vêm os acessos', 'Quantos visitantes, leads e vendas vieram de cada fonte: Instagram, WhatsApp, Google, e-mail, direto e outras.', ['A fonte é o primeiro acesso da pessoa no período.', 'Para separar bio, stories, direct e grupos, use links com UTM (Meus links → Gerador de links).', 'Conversão = vendas ÷ visitantes daquela fonte.']],
  funil: ['funnel', 'Funil e Quiz', 'Mostra até onde cada pessoa chegou no quiz e onde mais gente desiste.', ['"Maior perda" indica a tela que mais precisa de ajuste.', 'As respostas mostram o que o público sente; use isso nas legendas.', 'A tabela de leads mostra quem deixou e-mail e se comprou.']],
  vendas: ['cart', 'Vendas', 'Pedidos recebidos da Kiwify, com status, forma de pagamento e origem.'],
  recuperacao: ['refresh', 'Recuperação de vendas', 'Pessoas que quase compraram: carrinho abandonado, Pix gerado e não pago, cartão recusado e assinatura atrasada.', ['Quem compra depois aparece como "Recuperada" automaticamente.', 'O ADM vê os contatos completos e chama no WhatsApp com um clique.', 'Para o afiliado, os contatos aparecem mascarados (LGPD).']],
  publico: ['globe', 'Público e localização', 'Aparelho, sistema, navegador, estados e cidades de quem acessou.'],
  links: ['link', 'Seus links de divulgação', 'Copie os links e crie uma versão com UTM para cada lugar onde você divulga.'],
  kiwify: ['k', 'Minha conta Kiwify', 'Vendas direto da API da sua conta Kiwify. Opcional: as vendas com o seu código já aparecem nas outras telas.'],
  identidade: ['layers', 'Identidade Visual', 'O jeito da sua página: nome, @, logo, tom de voz e o visual padrão das frases e dos carrosséis. Configure uma vez e todo post sai no seu padrão.', ['Perfil editorial: a IA usa o tom de voz e o exemplo de legenda para escrever como você.', 'Modelo de Frases e Modelo de Carrossel: cores, fonte e posição do @, com prévia ao vivo.', 'Você pode ter várias páginas e replicar a mesma frase para todas.']],
  frases: ['quote', 'Criar Frases', 'Escreva uma ou várias frases e receba os cards prontos em 1080×1350, com legenda e hashtags.', ['Separe várias frases com uma linha contendo ---.', 'Coloque ==entre sinais de igual== o trecho que deve ganhar o destaque de pincel.', '"Ler print" lê a imagem de outro post e reescreve com a sua voz.', 'Depois de gerar: editar, virar Reels, baixar ZIP ou enviar ao Telegram.']],
  carrosseis: ['car', 'Criar Carrosséis', 'Carrossel completo a partir de um tema, vários temas de uma vez, ou com os textos que você escrever.', ['Tema com IA: escreva o assunto e escolha quantos slides.', 'Com "foto por slide" ligado, a IA cria uma imagem para cada slide (precisa da chave Gemini com geração de imagem).', 'No editor dá para trocar texto, foto, enquadramento e o modelo de cada slide.']],
  pastas: ['send', 'Pastas e Telegram', 'Organize os posts em pastas, baixe tudo em ZIP com as legendas e receba no Telegram para postar pelo celular.'],
  assinantes: ['heart', 'Assinantes e uso do app', 'Quantas pessoas pagam hoje, a receita mensal estimada e quem está usando o app.'],
  afiliados: ['users', 'Afiliados', 'Aprove cadastros, defina o código de cada afiliado e veja o ranking de vendas.', ['O código (afid) é o mesmo que aparece no link de afiliado da Kiwify, depois de ?afid=.', 'Afiliado só vê os números ligados ao código dele.']],
  servidor: ['server', 'Servidor', 'Situação do site, do banco de dados e dos lembretes automáticos.'],
  config: ['gear', 'Configurações', 'Seus dados, a chave da inteligência artificial e as conexões do programa.'],
};
export function intro(view) {
  const it = INTRO[view]; if (!it) return '';
  return `<div class="page-intro"><div class="ic">${I(it[0])}</div><div style="flex:1"><b>${esc(it[1])}</b><p>${esc(it[2])}</p>${it[3] ? `<details><summary>Como usar esta tela</summary><ul>${it[3].map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}</div></div>`;
}

/* ---------- Comece aqui ---------- */
export function guideSteps() {
  const st = ST.settings || {}; const tg = ST.tg || {}; const adm = isAdmin();
  const pageTouched = ST.pages.some((p) => p.logo_path || p.updated_at !== p.created_at);
  const steps = [
    { id: 'perfil', done: !!(S.me?.name && S.me?.phone), t: 'Complete seu cadastro', d: 'Nome, WhatsApp e o e-mail da sua conta Kiwify', go: 'config', btn: 'Abrir Configurações',
      body: `<ol><li>Abra <b>Configurações</b> no fim do menu.</li><li>Confira nome, WhatsApp e Instagram.</li><li>Em <b>E-mail da conta Kiwify</b>, use o mesmo e-mail com que você entra na Kiwify. É por ele que as suas comissões aparecem aqui.</li><li>Clique em <b>Salvar</b>.</li></ol>` },
    adm ? null : { id: 'afid', done: !!S.me?.afid, t: 'Seu código de afiliado', d: 'Liga os acessos e as vendas dos seus links a você', go: 'links', btn: 'Ver meus links',
      body: `<ol><li>Na Kiwify, entre na sua área de afiliado e abra o produto <b>App Devocional</b>.</li><li>Copie o seu link de divulgação. Ele termina com <span class="kbd">?afid=SEU_CODIGO</span>.</li><li>O código é o que vem depois de <span class="kbd">afid=</span>. Ele é cadastrado na sua aprovação. Se ainda aparecer "não definido" em Meus links, mande o código para a equipe.</li></ol>` },
    { id: 'gemini', done: !!st.gemini, t: 'Conecte a inteligência artificial (Google Gemini)', d: 'Escreve legendas, lê prints, cria carrosséis e fotos', go: 'config', btn: 'Colar a chave',
      body: `<ol><li>Acesse <a href="#" data-a="open" data-v="https://aistudio.google.com/apikey">aistudio.google.com/apikey</a> e entre com a sua conta Google.</li><li>Clique em <b>Create API key</b> (Criar chave de API) e copie a chave que aparecer.</li><li>Aqui na Central, abra <b>Configurações</b>, cole em <b>Chave da API</b> e clique em <b>Salvar</b>.</li><li>Clique em <b>Testar</b>. Se aparecer "Gemini respondeu", está pronto.</li></ol><p class="muted">O uso de texto é gratuito dentro do limite do Google. A criação de fotos pode exigir faturamento ativo na conta do AI Studio; sem isso, envie as fotos manualmente nos carrosséis.</p>` },
    { id: 'identidade', done: pageTouched, t: 'Monte a sua Identidade Visual', d: 'Logo, @, tom de voz e o visual padrão dos posts', go: 'identidade', btn: 'Abrir Identidade Visual',
      body: `<ol><li>Abra <b>Identidade Visual</b> e clique em <b>Editar</b> na página que já vem pronta.</li><li>Em <b>Perfil editorial</b>, coloque o seu @, envie a sua logo e ajuste o tom de voz e o exemplo de legenda.</li><li>Na aba <b>Modelo de Frases</b>, escolha cores, fonte e posição do @. A prévia muda na hora.</li><li>Faça o mesmo em <b>Modelo de Carrossel</b> e clique em <b>Salvar página</b>.</li></ol>` },
    { id: 'post', done: ST.projects.length > 0, t: 'Crie o seu primeiro post', d: 'Um card de frase pronto em menos de um minuto', go: 'frases', btn: 'Criar Frases',
      body: `<ol><li>Abra <b>Criar Frases</b> e escreva uma frase. Marque o trecho forte com <span class="kbd">==assim==</span>.</li><li>Deixe ligado <b>Gerar legenda e hashtags com IA</b>.</li><li>Clique em <b>Gerar cards</b>. Depois use <b>Copiar legenda</b>, <b>ZIP</b> ou <b>Telegram</b> para postar.</li></ol>` },
    { id: 'telegram', done: !!tg.chat_id, t: 'Receba os posts no celular (Telegram)', d: 'Mande uma frase ou print no chat e receba o card pronto', go: 'gotg', btn: 'Conectar Telegram',
      body: `<ol><li>No Telegram, procure <b>@BotFather</b> (com o selo azul) e toque em <b>Começar</b>.</li><li>Envie <span class="kbd">/newbot</span>. Dê um nome (ex.: Meus Posts) e depois um usuário que termine em <b>bot</b> (ex.: meusposts_fulano_bot).</li><li>O BotFather responde com um <b>token</b> (algo como <span class="kbd">123456:ABC-xyz</span>). Copie.</li><li>Aqui, abra <b>Pastas e Telegram → Telegram</b>, cole o token e clique em <b>Conectar bot</b>.</li><li>Clique em <b>Abrir</b> no link de pareamento, toque em <b>Começar</b> no Telegram e depois em <b>Já pareei</b> aqui.</li></ol><p class="muted">O bot responde enquanto a Central estiver aberta no computador.</p>` },
    { id: 'utm', done: !!localStorage.getItem('utm_usado'), t: 'Crie links com UTM para cada lugar', d: 'Descubra se vende mais pela bio, stories, direct ou WhatsApp', go: 'links', btn: 'Gerar links',
      body: `<ol><li>Abra <b>Meus links</b> e desça até <b>Gerador de links</b>.</li><li>Escolha um atalho (Bio do Instagram, Stories, Direct…) e copie o link.</li><li>Use um link diferente em cada lugar. Em <b>Origens</b> você vê quantos acessos, leads e vendas vieram de cada um.</li></ol>` },
    { id: 'kiwify', done: !!st.kiwify, optional: true, t: 'Conecte a API da sua Kiwify (opcional)', d: 'Mostra as vendas direto da sua conta Kiwify', go: 'kiwify', btn: 'Abrir Minha Kiwify',
      body: `<ol><li>Na Kiwify, abra <b>Apps → API</b> e clique em <b>Criar API Key</b>.</li><li>Copie o <b>Client ID</b>, o <b>Client Secret</b> e o <b>Account ID</b>.</li><li>Aqui, abra <b>Minha Kiwify</b>, cole os três e clique em <b>Conectar</b>.</li></ol><p class="muted">As chaves ficam criptografadas só neste computador. As vendas feitas com o seu código já aparecem nas outras telas mesmo sem esta conexão.</p>` },
  ].filter(Boolean);
  return steps;
}
export function viewGuia() {
  const steps = guideSteps(); const req = steps.filter((s) => !s.optional); const done = req.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  return `<div class="card"><div class="row between"><div><div class="eyebrow">Comece aqui</div><h3 style="font-size:20px;margin-top:4px">${done === req.length ? 'Tudo pronto! Sua Central está configurada.' : `Faltam ${req.length - done} ${req.length - done === 1 ? 'passo' : 'passos'} para deixar tudo pronto`}</h3></div><span class="pill gold">${done}/${req.length}</span></div>
   <div class="progress" style="margin-top:14px"><i style="width:${(done / req.length) * 100}%"></i></div>
   <p class="muted small" style="margin-top:10px">Siga na ordem. Cada passo mostra exatamente onde clicar e marca sozinho quando estiver concluído.</p></div>
  <div class="steps">${steps.map((s, i) => `<details class="step ${s.done ? 'done' : ''}" ${s === next ? 'open' : ''}><summary><span class="num">${s.done ? I('check') : i + 1}</span><span class="sb"><b>${esc(s.t)}${s.optional ? ' <span class="pill">opcional</span>' : ''}</b><span>${esc(s.d)}</span></span>${s.done ? '<span class="pill ok">Concluído</span>' : '<span class="pill warn">Pendente</span>'}</summary>
   <div class="body">${s.body}<button class="btn ${s.done ? '' : 'gold'} sm" data-a="${s.go === 'gotg' ? 'gotg' : 'go'}" data-v="${s.go}">${esc(s.btn)} →</button></div></details>`).join('')}</div>
  <div class="card"><h3>Como a Central funciona</h3><div class="grid g2" style="margin-top:12px">
   <div><b>Métricas (na nuvem)</b><p class="muted small">Tudo que acontece no site e na Kiwify chega aqui em tempo real: acessos, origem, quiz, vendas e recuperação. ${isAdmin() ? 'Você vê todos os dados.' : 'Você vê só o que veio dos seus links.'}</p></div>
   <div><b>Estúdio (no seu computador)</b><p class="muted small">Frases, carrosséis, Reels e o bot do Telegram rodam neste computador, com a sua chave de IA. Os arquivos ficam salvos aqui e não vão para a nuvem.</p></div></div></div>`;
}
export function guidePending() { try { const s = guideSteps().filter((x) => !x.optional); return s.length - s.filter((x) => x.done).length; } catch { return 0; } }
