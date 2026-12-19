// Monta a interface (ui/dist) e copia as fontes usadas nos modelos para main/fonts.
const fs = require('fs'), path = require('path'), esbuild = require('esbuild');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'ui/dist');
fs.mkdirSync(dist, { recursive: true });
const fontsOut = path.join(root, 'main/fonts');
fs.mkdirSync(fontsOut, { recursive: true });
for (const slug of ['open-sans', 'inter', 'montserrat', 'poppins', 'anton', 'bebas-neue', 'playfair-display', 'lora']) {
  const dir = path.join(root, 'node_modules/@fontsource', slug, 'files');
  for (const f of fs.readdirSync(dir)) if (/-latin-\d+-normal\.woff2$/.test(f)) fs.copyFileSync(path.join(dir, f), path.join(fontsOut, f));
}
esbuild.buildSync({ entryPoints: [path.join(root, 'ui/src/app.js')], bundle: true, outfile: path.join(dist, 'app.js'), format: 'iife', target: 'chrome128', minify: true, legalComments: 'none' });
for (const f of ['index.html', 'styles.css']) fs.copyFileSync(path.join(root, 'ui/src', f), path.join(dist, f));
fs.copyFileSync(path.join(root, 'shared/templates.js'), path.join(dist, 'templates.js'));
for (const f of ['logo.svg', 'abertura.mp3']) { const p = path.join(root, 'ui/src', f); if (fs.existsSync(p)) fs.copyFileSync(p, path.join(dist, f)); }
esbuild.buildSync({ entryPoints: [path.join(root, 'main/main.js')], bundle: true, platform: 'node', target: 'node20', outfile: path.join(root, 'main/bundle.js'), external: ['electron'], legalComments: 'none' });
console.log('UI e processo principal prontos');
