import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const check = process.argv.includes('--check');
const read = (path) => readFileSync(path, 'utf8');
const catalog = JSON.parse(read('gallery.json'));
const seen = new Set();
const cards = [];
const entries = [];
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function verify(ok, message) {
  if (!ok) throw new Error(message);
}
function sync(file, content) {
  if (check) verify(read(file) === content, `Outdated ${file}. Run node scripts/gallery.mjs`);
  else writeFileSync(file, content);
}

// Keep normal builds dependency-free. Refresh QR codes only when a link changes.
const social = JSON.parse(read('scripts/site.json'));
verify(typeof social.douyin === 'string' && /^\d+$/.test(social.douyin), 'Expected a numeric Douyin ID');
if (social.douyinProfile) {
  const profile = new URL(social.douyinProfile);
  verify(profile.protocol === 'https:' && profile.hostname === 'www.douyin.com' &&
    /^\/user\/(?!self\/?$)[\w-]+\/?$/.test(profile.pathname), 'Expected a public Douyin profile URL');
}
const douyin = social.douyinProfile || 'https://www.douyin.com/search/' + social.douyin + '?type=user';
const refresh = process.argv.includes('--update-qr');
verify(!(refresh && check), 'Run --update-qr separately from --check');
async function qrCode(platform, url) {
  const file = 'scripts/qr/' + platform + '.svg';
  const description = '<desc>' + escape(url) + '</desc>';
  if (refresh) {
    const qr = createRequire(import.meta.url)('qrcode');
    const svg = await qr.toString(url, { type: 'svg', margin: 4, errorCorrectionLevel: 'Q' });
    writeFileSync(file, svg.replace('</svg>', () => description + '</svg>'));
  }
  const svg = read(file);
  verify(svg.includes(description), 'Outdated ' + file + '. Run node scripts/gallery.mjs --update-qr');
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}
social.douyinLink = douyin;
social.douyinQR = await qrCode('douyin', douyin);
social.xiaohongshuQR = await qrCode('xiaohongshu', social.xiaohongshu);

// Carry the license and just the glyphs this document needs, even when downloaded.
function face(file, name, family, weight) {
  const data = readFileSync('scripts/fonts/' + file + '.woff2').toString('base64');
  return `/* ${family} subset
${read('scripts/fonts/' + family + '-OFL.txt').trim()}
*/
@font-face{font-family:"${name}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${data}) format('woff2')}`;
}
const homeType = [
  face('titles', 'Park Serif', 'NotoSerifSC', '200 900'),
  face('ui', 'Park Sans', 'NotoSansSC', '100 900'),
].join('\n');
const controlType = face('controls', 'Park Sans', 'NotoSansSC', 500);
const clockType = face('clock', 'Park Clock', 'NotoSerifSC', 500);

verify(Array.isArray(catalog) && catalog.length > 0, 'Expected a non-empty gallery.json array');
for (const [i, item] of catalog.entries()) {
  const { slug, title, description } = item;
  verify(typeof slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug), `Invalid slug at entry ${i + 1}`);
  verify(!seen.has(slug), `Duplicate slug: ${slug}`);
  seen.add(slug);
  for (const key of ['title', 'description', 'category', 'hint', 'closed', 'open']) {
    verify(typeof item[key] === 'string' && item[key].trim(), `Missing ${key} for ${slug}`);
  }
  const dir = 'pages/' + slug;
  const files = readdirSync(dir, { withFileTypes: true }).filter((f) => !f.name.startsWith('.'));
  verify(files.length === 3 && files.every((f) => f.isFile()), `Check files in ${dir}`);
  verify(read(dir + '/README.md').startsWith('# '), `Missing README title for ${slug}`);
  const path = dir + '/index.html';
  let page = read(path);
  if (slug !== 'christmas-lake') {
    const fonts = slug === 'midnight' ? controlType + '\n' + clockType : controlType;
    const controls = read('scripts/standalone.html').trim()
      .replace('/* fonts */', () => fonts)
      .replace('/* spread */', () => read('scripts/spread.js').trim());
    const marker = /<!-- standalone:start -->[\s\S]*?<!-- standalone:end -->/;
    const updated = marker.test(page)
      ? page.replace(marker, () => controls)
      : page.replace(/<\/body>/i, () => controls + '\n</body>');
    verify(updated.includes(controls), 'Invalid scene: ' + slug);
    if (page !== updated) sync(path, updated);
    page = updated;
  }
  verify(page.includes("scene:openness") && page.includes(read('scripts/spread.js').trim()), 'Missing gesture support: ' + slug);
  verify(/<!doctype html>/i.test(page) && /<title>.+<\/title>/i.test(page), `Invalid HTML: ${dir}`);
  const image = readFileSync(dir + '/preview.jpg');
  verify(image[0] === 255 && image[1] === 216, `Expected a JPEG cover: ${dir}`);
  const bytes = statSync(dir + '/index.html').size;
  const size = bytes < 1e6 ? Math.ceil(bytes / 1000) + ' KB' : (bytes / 1e6).toFixed(2) + ' MB';
  const number = String(i + 1).padStart(3, '0');
  const name = escape(title);
  const url = 'https://html.gameapi.cloud/#' + slug;
  const card = `<article data-scene="${i}">
    <a class="cover" data-open="${i}" href="${dir}/index.html">
      <img src="assets/${slug}.webp" alt="" width="640" height="360" loading="lazy"><b>${name}</b>
    </a>
    <button data-fav="${i}" aria-label="收藏${name}"><i data-icon="heart"></i></button>
  </article>`;
  cards.push(card);
  verify(statSync('assets/' + slug + '.webp').size > 0, 'Missing cover: ' + slug);
  verify(statSync('assets/open-' + slug + '.webp').size > 0, 'Missing gesture preview: ' + slug);
  if (item.hero) verify(statSync(item.hero).size > 0, 'Missing featured artwork');
  entries.unshift(`### ${number} · [${name}](${url})

${escape(description)}

[![${name}预览](${dir}/preview.jpg)](${url})

[打开作品](${url}) · [使用说明](${dir}/README.md) · [查看 HTML](${dir}/index.html) · ${size}`);
}

for (const item of readdirSync('pages', { withFileTypes: true })) {
  if (!item.name.startsWith('.')) verify(item.isDirectory() && seen.has(item.name), 'Unlisted entry: ' + item.name);
}
const template = read('scripts/layout.html');
const readme = read('README.md');
const block = /<!-- gallery:start -->[\s\S]*?<!-- gallery:end -->/;
verify(template.includes('<!-- cards -->') && block.test(readme), 'Missing gallery markers');
// The featured Christmas scene also appears at the end of the shelf.
cards.push(cards.shift());
const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');
const scripts = ['ui', 'player', 'input', 'start'].map((name) => read('scripts/' + name + '.js')).join('\n');
sync(
  'index.html',
  template
    .replace('<!-- cards -->', () => cards.join('\n'))
    .replace('/* style */', () => homeType + '\n' + read('scripts/gallery.css'))
    .replace('/* catalog */', () => json(catalog))
    .replace('/* social */', () => json(social))
    .replace('/* scripts */', () => scripts)
);
sync(
  'README.md',
  readme.replace(block, () => '<!-- gallery:start -->\n\n' + entries.join('\n\n') + '\n\n<!-- gallery:end -->')
);
console.log(`${check ? 'Verified' : 'Updated'} ${seen.size} page(s).`);
