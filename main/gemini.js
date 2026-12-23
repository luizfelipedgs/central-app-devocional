// Google Gemini: legendas, OCR de prints, carrosséis (tema ou lote) e imagens por slide.
const fs = require('fs'), path = require('path');
const store = require('./store');
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';

const key = () => { const k = store.getSecret('gemini_api_key'); if (!k) throw new Error('Configure a chave do Gemini em Configurações.'); return k; };
// Modelos em ordem de preferência. Se o Google aposentar um, o programa passa para o próximo e lembra qual funcionou.
const TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.6-flash'];
const IMAGE_MODELS = ['gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image', 'gemini-3-pro-image'];
const old = (m) => !m || /^gemini-(1|2)\./.test(m);
const textModel = () => { const m = store.getSetting('gemini_model', ''); return old(m) ? TEXT_MODELS[0] : m; };
const imageModel = () => { const m = store.getSetting('gemini_image_model', ''); return old(m) ? IMAGE_MODELS[0] : m; };
const retired = (msg, st) => st === 404 || /no longer available|not found|is not supported|deprecated|unsupported model/i.test(msg || '');

async function once(model, body) {
  const r = await fetch(BASE + model + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key() }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error?.message || String(r.status)); e.status = r.status; throw e; }
  return d;
}
async function call(model, body) {
  const isImg = IMAGE_MODELS.includes(model) || /image/.test(model);
  const list = [model, ...(isImg ? IMAGE_MODELS : TEXT_MODELS).filter((m) => m !== model)];
  let last;
  for (const m of list) {
    try { const d = await once(m, body); if (m !== model) store.setSetting(isImg ? 'gemini_image_model' : 'gemini_model', m); return d; }
    catch (e) { last = e; if (!retired(e.message, e.status)) break; }
  }
  if (/api key|API_KEY|permission/i.test(last?.message || '')) throw new Error('Gemini: a chave da API não foi aceita. Confira a chave em Configurações.');
  if (/quota|rate|exhausted/i.test(last?.message || '')) throw new Error('Gemini: limite de uso atingido. Aguarde alguns minutos ou ative o faturamento no Google AI Studio.');
  throw new Error('Gemini: ' + (last?.message || 'erro desconhecido'));
}
async function json(prompt, schema, images, temperature) {
  const parts = [{ text: prompt }];
  for (const im of images || []) parts.push({ inline_data: { mime_type: im.mime || 'image/png', data: im.data } });
  const d = await call(textModel(), { contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: temperature ?? (images?.length ? 0.2 : 0.9) } });
  const txt = d.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '{}';
  return JSON.parse(txt);
}

function voice(page) {
  if (!page) return '';
  return `Página: ${page.name || ''} (${page.handle || ''}). Nicho: ${page.niche || ''}. Público-alvo: ${page.target_audience || ''}.
Tom de voz: ${page.tone || ''}. Exemplo de legenda da página: """${page.sample_caption || ''}""". CTA padrão: ${page.default_cta || ''}.
Padrão de legenda: ${page.caption_pattern || ''}. Palavras a evitar: ${page.forbidden_words || ''}.
Regras fixas: português do Brasil com acentuação e pontuação corretas (á, ç, ã, é…); escrita direta; nunca usar frases de contraste do tipo "não é X, é Y" ou "não precisa X, precisa Y".`;
}
const S = { STRING: { type: 'STRING' }, INT: { type: 'INTEGER' } };
// Padrão das legendas: parágrafos curtos separados por uma linha em branco, sem hashtags.
const FORMAT = 'Formato da legenda: parágrafos curtos (1 a 3 frases cada), separados por uma linha em branco. Não use hashtags.';
const paragraphs = (t) => String(t || '').replace(/(^|\s)#[\p{L}\p{N}_]+/gu, '').replace(/\r/g, '').split(/\n+/).map((x) => x.trim()).filter(Boolean).join('\n\n');

async function phraseCaption(phrase, page, pattern) {
  return json(`Crie a legenda de um post de Instagram para a frase abaixo, seguindo a identidade da página.
${voice(page)}
${pattern ? 'Estrutura pedida para a legenda: ' + pattern : ''}
Frase do post: """${phrase.replace(/==/g, '')}"""
${FORMAT}`, { type: 'OBJECT', properties: { caption: S.STRING }, required: ['caption'] }).then((r) => ({ caption: paragraphs(r.caption), hashtags: '' }));
}

// mode 'copy': transcreve o texto do print exatamente como está. mode 'adapt': reescreve com a voz da página.
async function ocrPrint(b64, mime, page, extra, plain, mode) {
  if (mode !== 'adapt') {
    const r = await json(`Transcreva exatamente o texto principal desta imagem (a frase do post). Copie palavra por palavra, com a mesma acentuação, pontuação, aspas e quebras de frase. Não reescreva, não resuma, não corrija e não acrescente nada. Ignore @, nomes de perfil, logos, marcas d'água e textos de interface.`,
      { type: 'OBJECT', properties: { phrase: S.STRING }, required: ['phrase'] }, [{ data: b64, mime }]);
    return { phrase: String(r.phrase || '').trim() };
  }
  return json(`Leia o texto principal desta imagem (print de post ou frase). Reescreva a ideia com as palavras da página abaixo, mantendo o sentido e o tamanho parecido.
${plain ? 'Não use marcações de destaque.' : 'Marque com ==assim== a parte mais forte (no máximo 1 trecho).'} ${extra || ''}
${voice(page)}`, { type: 'OBJECT', properties: { original: S.STRING, phrase: S.STRING }, required: ['phrase'] }, [{ data: b64, mime }]);
}

const carouselSchema = { type: 'OBJECT', properties: {
  title: S.STRING, caption: S.STRING, hashtags: S.STRING,
  slides: { type: 'ARRAY', items: { type: 'OBJECT', properties: { slide_number: S.INT, text: S.STRING, photo_query: S.STRING, layout_role: S.STRING }, required: ['slide_number', 'text'] } },
}, required: ['title', 'caption', 'hashtags', 'slides'] };

async function carousel(source, num, extra, page) {
  const r = await json(`Crie um carrossel de Instagram com exatamente ${num} slides sobre: """${source}""".
Slide 1: gancho forte (até 12 palavras). Slides do meio: uma ideia por slide, até 35 palavras. Último slide: chamada para ação.
Marque no máximo 1 trecho por slide com ==assim== para destaque. ${FORMAT} Deixe hashtags vazio. Em cada slide, descreva em photo_query (em inglês) uma fotografia que combine.
layout_role: "capa", "conteudo" ou "cta". ${extra || ''}
${voice(page)}`, carouselSchema);
  return Object.assign(r, { caption: paragraphs(r.caption), hashtags: '' });
}

async function slideImage(query, slideText, page) {
  const d = await call(imageModel(), { contents: [{ role: 'user', parts: [{ text: `Realistic editorial photograph, vertical framing, no text, no letters, no logos. Subject: ${query}. Mood fitting this message: "${String(slideText).replace(/==/g, '').slice(0, 200)}". Niche: ${page?.niche || ''}.` }] }] });
  const part = d.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
  const inl = part?.inlineData || part?.inline_data;
  if (!inl) return null;
  const file = path.join(store.dir(), 'assets', 'img-' + Date.now() + Math.random().toString(36).slice(2, 6) + '.png');
  fs.writeFileSync(file, Buffer.from(inl.data, 'base64'));
  return file;
}

async function test() { const d = await json('Responda {"ok":true}', { type: 'OBJECT', properties: { ok: { type: 'BOOLEAN' } } }); return !!d.ok; }

module.exports = { phraseCaption, ocrPrint, carousel, slideImage, test };
