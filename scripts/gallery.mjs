import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const check = process.argv.includes('--check');
const read = path => readFileSync(path, 'utf8');
const catalog = JSON.parse(read('gallery.json'));
const seen = new Set();
const cards = [];
const entries = [];
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function verify(ok, message) {
  if (!ok) throw new Error(message);
}
function sync(file, content) {
  if (check) verify(read(file) === content, `Outdated ${file}. Run node scripts/gallery.mjs`);
  else writeFileSync(file, content);
}

verify(Array.isArray(catalog) && catalog.length > 0, 'Expected a non-empty gallery.json array');
for (const [i, item] of catalog.entries()) {
  const { slug, title, description } = item;
  verify(typeof slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug), `Invalid slug at entry ${i + 1}`);
  verify(!seen.has(slug), `Duplicate slug: ${slug}`);
  seen.add(slug);
  for (const key of ['title', 'description']) {
    verify(typeof item[key] === 'string' && item[key].trim(), `Missing ${key} for ${slug}`);
  }
  const dir = 'pages/' + slug;
  const files = readdirSync(dir, { withFileTypes: true }).filter(f => !f.name.startsWith('.'));
  verify(files.length === 3 && files.every(f => f.isFile()), `Check files in ${dir}`);
  verify(read(dir + '/README.md').startsWith('# '), `Missing README title for ${slug}`);
  const page = read(dir + '/index.html');
  verify(/<!doctype html>/i.test(page) && /<title>.+<\/title>/i.test(page), `Invalid HTML: ${dir}`);
  const image = readFileSync(dir + '/preview.jpg');
  verify(image[0] === 255 && image[1] === 216, `Expected a JPEG cover: ${dir}`);
  const bytes = statSync(dir + '/index.html').size;
  const size = bytes < 1e6 ? Math.ceil(bytes / 1000) + ' KB' : (bytes / 1e6).toFixed(2) + ' MB';
  const number = String(i + 1).padStart(3, '0');
  const name = escape(title);
  const url = 'https://html.gameapi.cloud/' + dir + '/';
  cards.unshift(`      <article>
        <a class="cover" href="${dir}/index.html" aria-label="打开${name}">
          <img src="${dir}/preview.jpg" alt="${name}预览" width="1600" height="900"${i < catalog.length - 1 ? ' loading="lazy"' : ''}>
        </a>
        <section>
          <span class="serial">Nº ${number}</span>
          <h2>${name}</h2>
          <p>${escape(description)}</p>
          <div class="actions">
            <a class="open" href="${dir}/index.html">打开作品<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5h14v14"/></svg></a>
            <a class="download" href="${dir}/index.html" download="${slug}.html"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>下载 HTML <small>${size}</small></a>
          </div>
        </section>
      </article>`);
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
sync('index.html', template.replace('<!-- cards -->', () => cards.join('\n')));
sync('README.md', readme.replace(block, () => '<!-- gallery:start -->\n\n' + entries.join('\n\n') + '\n\n<!-- gallery:end -->'));
console.log(`${check ? 'Verified' : 'Updated'} ${seen.size} page(s).`);
