/* Modelos 1080×1350 (Frases e Carrosséis) e 1080×1920 (Reels).
   O mesmo HTML é usado na prévia da tela e na exportação do PNG, garantindo arte idêntica. */
(function (root) {
  const W = 1080, H = 1350;
  const FONTS = ['Open Sans', 'Inter', 'Montserrat', 'Poppins', 'Anton', 'Bebas Neue', 'Playfair Display', 'Lora'];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fileUrl = (p) => !p ? '' : /^(https?|data|file):/.test(p) ? p : 'file:///' + String(p).replace(/\\/g, '/').replace(/^\/+/, '');

  function brushSvg(color) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 60' preserveAspectRatio='none'><path d='M6 34 C40 14 120 12 200 16 C280 20 350 10 394 22 C398 30 396 44 388 50 C300 56 210 46 120 52 C70 55 30 54 8 50 C2 46 2 40 6 34Z' fill='${color}'/></svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }
  // ==trecho== vira destaque de pincel; **trecho** vira negrito; quebras de linha são mantidas
  function richText(t, hl) {
    let s = esc(t);
    s = s.replace(/==(.+?)==/g, (_, x) => `<span class="hl" style="background-image:url(&quot;${brushSvg(hl)}&quot;)">${x}</span>`);
    s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    return s.replace(/\n/g, '<br>');
  }
  function fontFaces(fontsDir) {
    if (!fontsDir) return '';
    const base = fileUrl(fontsDir).replace(/\/?$/, '/');
    const map = { 'Open Sans': 'open-sans', 'Inter': 'inter', 'Montserrat': 'montserrat', 'Poppins': 'poppins', 'Anton': 'anton', 'Bebas Neue': 'bebas-neue', 'Playfair Display': 'playfair-display', 'Lora': 'lora' };
    const weights = ['400', '500', '600', '700', '800', '900'];
    let css = '';
    for (const [fam, slug] of Object.entries(map)) for (const w of weights)
      css += `@font-face{font-family:'${fam}';font-weight:${w};font-style:normal;src:url('${base}${slug}-latin-${w}-normal.woff2') format('woff2');font-display:block}\n`;
    return css;
  }
  const textures = {
    none: '',
    grain: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")`,
    paper: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.02 .3' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)' opacity='.35'/%3E%3C/svg%3E")`,
  };
  function doc(inner, w, h, fontsDir, extraCss) {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontFaces(fontsDir)}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:${w}px;height:${h}px;overflow:hidden;background:#000}
.c{position:relative;width:${w}px;height:${h}px;overflow:hidden}
.hl{background-repeat:no-repeat;background-size:100% 70%;background-position:0 70%;padding:0 .12em;margin:0 -.06em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.tex{position:absolute;inset:0;pointer-events:none;mix-blend-mode:overlay;opacity:.5}
${extraCss || ''}</style></head><body><div class="c">${inner}</div></body></html>`;
  }

  /* ---------------- FRASES ---------------- */
  const FRASE_DEFAULT = { template: 'white', bg_color: '#FFFFFF', text_color: '#12110F', handle_color: '#12110F', highlight_color: '#DDA53A',
    font_family: 'Inter', font_weight: '700', font_size: 52, line_height: 1.25, letter_spacing: 0, align: 'left', margin_x: 115,
    handle_pos: 'bottom-left', handle_size: 26, text_shadow: false, text_outline: false, pill_bg: false, texture: 'none',
    bg_image_path: '', bg_image_paths: [], image_opacity: 0.5, show_logo: true };

  function resolveFraseCfg(cfg, cardIndex) {
    const c = Object.assign({}, FRASE_DEFAULT, cfg || {});
    const list = (c.bg_image_paths || []).filter(Boolean).slice(0, 5);
    if (c.template === 'photo_bg' && list.length) c.bg_image_path = list[(Math.max(1, cardIndex || 1) - 1) % list.length];
    if (c.template === 'black') { c.bg_color = cfg?.bg_color && cfg.bg_color.toLowerCase() !== '#ffffff' ? cfg.bg_color : '#000000'; }
    if (c.template === 'photo_bg') c.bg_color = '#000000';
    return c;
  }

  function handleBlock(page, c, pos, size, color, mx, w, h) {
    const handle = page?.handle ? (page.handle.startsWith('@') ? page.handle : '@' + page.handle) : '';
    if (!handle && !page?.logo_path) return '';
    const [v, hz] = pos.split('-');
    const style = [`position:absolute`, v === 'top' ? `top:${Math.round(h * 0.07)}px` : `bottom:${Math.round(h * 0.07)}px`,
      hz === 'left' ? `left:${mx}px` : hz === 'right' ? `right:${mx}px` : `left:0;right:0;justify-content:center`].join(';');
    const logo = c.show_logo && page?.logo_path ? `<img src="${fileUrl(page.logo_path)}" style="width:${size * 1.9}px;height:${size * 1.9}px;border-radius:50%;object-fit:cover">` : '';
    return `<div style="${style};display:flex;align-items:center;gap:${size * .55}px;font:600 ${size}px '${c.font_family}',sans-serif;color:${color};letter-spacing:.01em">${logo}<span>${esc(handle)}</span></div>`;
  }

  function fraseHTML(phrase, cfgIn, page, cardIndex, opts) {
    opts = opts || {};
    const w = W, h = opts.height || H;
    const c = resolveFraseCfg(cfgIn, cardIndex);
    const fx = [c.text_shadow ? 'text-shadow:0 4px 18px rgba(0,0,0,.55)' : '', c.text_outline ? `-webkit-text-stroke:2px ${c.bg_color}` : ''].join(';');
    const pill = c.pill_bg ? `background:${c.text_color === '#ffffff' || c.text_color === '#FFFFFF' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.85)'};padding:.08em .32em;border-radius:.25em;-webkit-box-decoration-break:clone;box-decoration-break:clone;` : '';
    const photo = c.template === 'photo_bg' && c.bg_image_path
      ? `<img src="${fileUrl(c.bg_image_path)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:#000;opacity:${c.image_opacity}"></div>` : '';
    const tex = c.texture && c.texture !== 'none' ? `<div class="tex" style="background-image:${textures[c.texture]}"></div>` : '';
    const ai = c.align === 'center' ? 'center' : c.align === 'right' ? 'flex-end' : 'flex-start';
    const inner = `<div style="position:absolute;inset:0;background:${c.bg_color}"></div>${photo}${tex}
<div style="position:absolute;inset:0;padding:0 ${c.margin_x}px;display:flex;flex-direction:column;justify-content:center;align-items:${ai}">
<p style="font-family:'${c.font_family}',sans-serif;font-weight:${c.font_weight};font-size:${c.font_size}px;line-height:${c.line_height};letter-spacing:${c.letter_spacing}px;color:${c.text_color};text-align:${c.align};${fx}"><span style="${pill}">${richText(phrase, c.highlight_color)}</span></p></div>
${handleBlock(page, c, c.handle_pos, c.handle_size, c.handle_color, c.margin_x, w, h)}`;
    return doc(inner, w, h, opts.fontsDir);
  }

  /* ---------------- CARROSSEL ---------------- */
  const CAROUSEL_DEFAULT = { template: 'photo_top_gradient', bg_color: '#12110F', text_color: '#FFFFFF', font_family: 'Inter', font_weight: '700',
    font_size: 50, line_height: 1.15, letter_spacing: 0, align: 'left', show_counter: true, brand_mode: 'handle', brand_pos: 'bottom_left',
    highlight_color: '#DDA53A', layers: [] };
  const TEMPLATES = ['photo_top_gradient', 'photo_top_text_bottom', 'full_photo_gradient', 'text_top_photo_bottom', 'text_top_photo_bottom_dark', 'text_only', 'custom_layers'];

  function photoTag(slide, extra) {
    if (!slide?.photo) return `<div style="${extra};background:linear-gradient(135deg,#3a342c,#12110f)"></div>`;
    const cr = slide.crop || {}; const z = cr.zoom || 1, x = cr.x ?? 50, y = cr.y ?? 50;
    return `<div style="${extra};overflow:hidden"><img src="${fileUrl(slide.photo)}" style="width:100%;height:100%;object-fit:cover;object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%"></div>`;
  }

  function carouselSlideHTML(slide, cfgIn, page, i, n, opts) {
    opts = opts || {};
    const c = Object.assign({}, CAROUSEL_DEFAULT, cfgIn || {});
    const tpl = slide.template || c.template;
    let textColor = c.text_color, bg = c.bg_color, textArea = '', photo = '';
    const P = 56; // margem lateral
    if (tpl === 'photo_top_gradient') {
      photo = photoTag(slide, 'position:absolute;left:0;right:0;top:0;height:820px') + `<div style="position:absolute;left:0;right:0;top:520px;height:300px;background:linear-gradient(to bottom,transparent,${bg})"></div>`;
      textArea = `position:absolute;left:${P + 20}px;right:${P + 20}px;bottom:145px`;
    } else if (tpl === 'photo_top_text_bottom') {
      photo = photoTag(slide, 'position:absolute;left:0;right:0;top:0;height:680px');
      textArea = `position:absolute;left:${P + 20}px;right:${P + 20}px;top:680px;bottom:120px;display:flex;flex-direction:column;justify-content:center`;
    } else if (tpl === 'full_photo_gradient') {
      photo = photoTag(slide, 'position:absolute;inset:0') + `<div style="position:absolute;left:0;right:0;bottom:0;height:760px;background:linear-gradient(to bottom,transparent,rgba(0,0,0,.88))"></div>`;
      textColor = '#FFFFFF'; textArea = `position:absolute;left:${P + 20}px;right:${P + 20}px;bottom:145px`;
    } else if (tpl === 'text_top_photo_bottom') {
      bg = '#FFFFFF'; textColor = '#111111';
      photo = photoTag(slide, 'position:absolute;left:0;right:0;top:620px;bottom:0');
      textArea = `position:absolute;left:${P + 20}px;right:${P + 20}px;top:120px;height:460px;display:flex;flex-direction:column;justify-content:center`;
    } else if (tpl === 'text_top_photo_bottom_dark') {
      photo = photoTag(slide, 'position:absolute;left:0;right:0;top:620px;bottom:0');
      textArea = `position:absolute;left:${P + 20}px;right:${P + 20}px;top:120px;height:460px;display:flex;flex-direction:column;justify-content:center`;
    } else if (tpl === 'text_only') {
      textArea = `position:absolute;left:${P + 40}px;right:${P + 40}px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center`;
    }
    const handle = page?.handle ? (page.handle.startsWith('@') ? page.handle : '@' + page.handle) : '';
    const brandColor = tpl === 'text_top_photo_bottom' ? '#111111' : (tpl === 'full_photo_gradient' ? '#FFFFFF' : textColor);
    const counterPos = c.brand_pos === 'top_right' ? 'top:48px;left:56px' : 'top:48px;right:56px';
    const counter = c.show_counter && n > 1 ? `<div style="position:absolute;${counterPos};font:600 26px '${c.font_family}',sans-serif;color:${tpl === 'text_top_photo_bottom' ? '#111' : '#fff'};background:rgba(0,0,0,${tpl === 'text_top_photo_bottom' ? '0' : '.35'});padding:6px 16px;border-radius:30px">${i}/${n}</div>` : '';
    let brand = '';
    if (c.brand_mode !== 'none' && (handle || page?.logo_path)) {
      const content = c.brand_mode === 'logo' && page?.logo_path
        ? `<img src="${fileUrl(page.logo_path)}" style="width:68px;height:68px;border-radius:50%;object-fit:cover">`
        : `<span style="font:600 28px '${c.font_family}',sans-serif;color:${brandColor}">${esc(handle)}</span>`;
      const pos = { bottom_left: `left:${P + 20}px;bottom:52px`, bottom_center: 'left:0;right:0;bottom:52px;justify-content:center', top_right: 'right:56px;top:44px' }[c.brand_pos];
      if (c.brand_pos !== 'above_title_center') brand = `<div style="position:absolute;display:flex;${pos}">${content}</div>`;
      else brand = `<div data-above style="display:flex;justify-content:center;margin-bottom:26px">${content}</div>`;
    }
    const above = c.brand_pos === 'above_title_center' ? brand : '';
    if (c.brand_pos === 'above_title_center') brand = '';
    const isFirst = i === 1;
    const fs = isFirst ? Math.round(c.font_size * 1.18) : c.font_size;
    const textHtml = `${above}<p style="font-family:'${c.font_family}',sans-serif;font-weight:${c.font_weight};font-size:${fs}px;line-height:${c.line_height};letter-spacing:${c.letter_spacing}px;color:${textColor};text-align:${c.align}">${richText(slide.text, c.highlight_color)}</p>`;
    let inner;
    if (tpl === 'custom_layers') {
      const L = (c.layers || []).map((l) => {
        const box = `position:absolute;left:${l.x}%;top:${l.y}%;width:${l.w}%;height:${l.h}%;opacity:${l.opacity ?? 1}`;
        if (l.type === 'photo_zone') return photoTag(slide, box);
        if (l.type === 'shape') return `<div style="${box};background:${l.color || '#000'};border-radius:${l.radius || 0}px"></div>`;
        if (l.type === 'logo') return page?.logo_path ? `<img src="${fileUrl(page.logo_path)}" style="${box};object-fit:contain">` : '';
        if (l.type === 'image') return l.path ? `<img src="${fileUrl(l.path)}" style="${box};object-fit:cover">` : '';
        if (l.is_counter) return `<div style="${box};font:600 ${l.size || 26}px '${c.font_family}';color:${l.color || textColor}">${i}/${n}</div>`;
        if (l.type === 'handle') return `<div style="${box};font:600 ${l.size || 28}px '${c.font_family}';color:${l.color || textColor}">${esc(handle)}</div>`;
        if (l.is_slide_text || l.type === 'text') return `<div style="${box};display:flex;flex-direction:column;justify-content:center"><p style="font-family:'${c.font_family}';font-weight:${c.font_weight};font-size:${l.size || fs}px;line-height:${c.line_height};color:${l.color || textColor};text-align:${c.align}">${richText(l.is_slide_text ? slide.text : l.text, c.highlight_color)}</p></div>`;
        return '';
      }).join('');
      inner = `<div style="position:absolute;inset:0;background:${bg}"></div>${L}`;
    } else {
      inner = `<div style="position:absolute;inset:0;background:${bg}"></div>${photo}<div style="${textArea}">${textHtml}</div>${counter}${brand}`;
    }
    return doc(inner, W, H, opts.fontsDir);
  }

  /* ---------------- REELS (1080×1920) a partir de um card de frase ---------------- */
  function reelHTML(phrase, cfgIn, page, cardIndex, opts) {
    opts = opts || {};
    const c = resolveFraseCfg(cfgIn, cardIndex);
    const bg = opts.bg_color || c.bg_color;
    const base = Object.assign({}, cfgIn, { bg_color: bg, align: 'center', handle_pos: 'bottom-center' });
    return fraseHTML(phrase, base, page, cardIndex, { fontsDir: opts.fontsDir, height: 1920 });
  }

  const api = { W, H, FONTS, TEMPLATES, FRASE_DEFAULT, CAROUSEL_DEFAULT, fraseHTML, carouselSlideHTML, reelHTML, resolveFraseCfg, fileUrl, esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TPL = api;
})(typeof window !== 'undefined' ? window : globalThis);
