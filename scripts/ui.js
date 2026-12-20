const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const events = {
  palm: '<path d="M7 12V5a1.6 1.6 0 0 1 3.2 0v6-7.5a1.65 1.65 0 1 1 3.3 0V11 5a1.6 1.6 0 1 1 3.2 0v7-4.2a1.6 1.6 0 1 1 3.2 0v7.5a7 7 0 0 1-7 6.7h-1.2c-2.7 0-4.5-1.3-6-3.7L2.6 13a1.8 1.8 0 0 1 2.9-2.1L7 13.2Z"/>',
  expand: '<path d="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5"/>',
  shrink: '<path d="M8 4v5H3m18 0h-5V4m0 16v-5h5M3 15h5v5"/>',
  play: '<path d="M5 4a2 2 0 0 1 3-1.76l13 8a2.1 2.1 0 0 1 0 3.52l-13 8A2 2 0 0 1 5 20Z"/>',
  heart: '<path d="M12 21 3.8 13.2C-1.8 7.4 5.2-.4 11 4.8l1 1 1-1c5.8-5.2 12.8 2.6 7.2 8.4Z"/>',
  share:
    '<path d="M12 15V2m-5 5 5-5 5 5M6 10H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  prev: '<path d="M5 5v14m14-14L9 12l10 7Z"/>',
  next: '<path d="M19 5v14M5 5l10 7-10 7Z"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zm13 1 5 5m0-5-5 5"/>',
  spark: '<path d="M10 3q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10M19 0q.4 4 5 5-4 .4-5 5-.5-4-5-5 4-.4 5-5"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
  external: '<path d="M5 19 19 5M7 5h12v12"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
};
function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24">' + events[name] + '</svg>';
}
function paint(scope = document) {
  scope.querySelectorAll('[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)));
}
function escapeText(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
function bindButtons(action, fn) {
  $$('[data-do="' + action + '"]').forEach(fn);
}
const local = location.protocol === 'file:';
const player = $('#player'),
  layer = $('#layer'),
  shelf = $('#shelf');
const heroSlides = scenes.map((item, i) => (item.featured ? i : -1)).filter((i) => i >= 0);
let featured = 0,
  category = '全部场景',
  likesOnly = false,
  likes = new Set(),
  current = -1,
  toastTimer;
try {
  likes = new Set(JSON.parse(localStorage.getItem('park.likes') || '[]'));
} catch {}
const shown = () => (current < 0 ? featured : current);
const url = (i) => 'pages/' + scenes[i].slug + '/index.html';
const publicURL = (slug) => 'https://html.gameapi.cloud/#' + slug;
const full = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toast(text) {
  clearTimeout(toastTimer);
  $('#toast').hidden = false;
  $('#toast').textContent = text;
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 2400);
}
function toggleFull() {
  const fn = full()
    ? document.exitFullscreen || document.webkitExitFullscreen
    : document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
  if (!fn) return toast('浏览器未开放全屏，画面会自动铺满窗口');
  try {
    Promise.resolve(fn.call(full() ? document : document.documentElement)).catch(() =>
      toast('当前浏览器未允许全屏')
    );
  } catch {
    toast('当前浏览器未允许全屏');
  }
}
function syncFull() {
  bindButtons('fullscreen', (b) => {
    b.querySelector('i').innerHTML = icon(full() ? 'shrink' : 'expand');
    b.title = full() ? '退出全屏' : '全屏';
    b.setAttribute('aria-label', b.title);
  });
}
['fullscreenchange', 'webkitfullscreenchange'].forEach((e) => document.addEventListener(e, syncFull));
function favUI() {
  function set(b, i) {
    const yes = likes.has(scenes[i].slug);
    b.setAttribute('aria-pressed', String(yes));
    b.title = (yes ? '取消收藏' : '收藏') + scenes[i].title;
    b.setAttribute('aria-label', b.title);
  }
  bindButtons('like', (b) => set(b, shown()));
  $$('[data-fav]').forEach((b) => set(b, +b.dataset.fav));
}
function favorite(i = shown()) {
  const id = scenes[i].slug;
  if (likes.has(id)) likes.delete(id);
  else likes.add(id);
  try {
    localStorage.setItem('park.likes', JSON.stringify([...likes]));
  } catch {
    toast('收藏仅保留到本次关闭页面');
  }
  favUI();
  if (likesOnly) filterCards(false);
}
function feature(i) {
  featured = i;
  const item = scenes[i];
  let image = $('#hero-' + i);
  if (!image) {
    image = new Image();
    image.id = 'hero-' + i;
    image.alt = '';
    image.fetchPriority = 'high';
    image.src = item.hero || 'pages/' + item.slug + '/preview.jpg';
    if (!item.hero) image.className = 'alt';
    $('#backdrop').append(image);
  }
  const finish = () => {
    if (featured !== i) return;
    $$('.backdrop .selected').forEach((el) => el.classList.remove('selected'));
    image.classList.add('selected');
  };
  if (image.complete) finish();
  else image.onload = finish;
  $('#title').textContent = item.title;
  $('#line').textContent = item.description;
  $$('#dots button').forEach((b) => {
    b.classList.toggle('selected', +b.dataset.feature === i);
    b.setAttribute('aria-pressed', String(+b.dataset.feature === i));
  });
  favUI();
}
function shiftFeature(n) {
  feature(heroSlides[(heroSlides.indexOf(featured) + n + heroSlides.length) % heroSlides.length]);
}
function updateArrows() {
  const max = shelf.scrollWidth - shelf.clientWidth;
  $('.pager').hidden = max < 5;
  $('[data-do="left"]').disabled = shelf.scrollLeft < 5;
  $('[data-do="right"]').disabled = shelf.scrollLeft >= max - 5;
}
function paginate(dir) {
  const item = shelf.querySelector('article:not([hidden])');
  if (!item) return;
  const stride = item.getBoundingClientRect().width + parseFloat(getComputedStyle(shelf).columnGap);
  shelf.scrollBy({ left: dir * stride * Math.max(1, Math.round(shelf.clientWidth / stride)), behavior: 'smooth' });
}
function filterCards(reset = true) {
  let count = 0;
  $$('article').forEach((el) => {
    const s = scenes[+el.dataset.scene];
    el.hidden = (category !== '全部场景' && category !== s.category) || (likesOnly && !likes.has(s.slug));
    if (!el.hidden) count++;
  });
  $$('.filters button').forEach((b) => {
    b.classList.toggle('chosen', b.dataset.category === category);
    b.setAttribute('aria-pressed', String(b.dataset.category === category));
  });
  $$('.nav [data-nav]').forEach((b) => {
    const chosen = (b.dataset.nav === 'likes') === likesOnly;
    b.classList.toggle('chosen', chosen);
    b.setAttribute('aria-pressed', String(chosen));
  });
  $('#empty').hidden = count !== 0;
  $('#empty span').textContent =
    likesOnly && likes.size ? '这个分类还没有收藏。' : '还没有收藏，点场景上的爱心就能存到这里。';
  if (reset) shelf.scrollLeft = 0;
  updateArrows();
}
let lastFocus = null;
function dialog(kind, title, html) {
  clearTimeout(toastTimer);
  $('#toast').hidden = true;
  if (layer.hidden) lastFocus = document.activeElement;
  $('#panel').dataset.view = kind;
  $('#panel').scrollTop = 0;
  $('#heading').textContent = title;
  $('#contents').innerHTML = html;
  $('#gallery').inert = player.inert = true;
  layer.hidden = false;
  document.body.classList.add('modal');
  $('#panel').focus();
}
function dismiss() {
  if (layer.hidden) return;
  layer.hidden = true;
  document.body.classList.remove('modal');
  $('#gallery').inert = current >= 0;
  player.inert = false;
  if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
  if (current >= 0) reveal();
}
const redbook = '\u5c0f\u7ea2\u4e66';
function author() {
  const douyinAction = social.douyinProfile ? '扫码看主页' : '扫码搜索';
  function code(platform, action, link, src) {
    return '<a class="qr" target="_blank" rel="noopener noreferrer" href="' + escapeText(link) + '">' +
      '<span><b>' + platform + '</b>' + action + '</span>' +
      '<img alt="' + platform + '二维码" src="' + src + '"></a>';
  }
  dialog(
    'author',
    '关注作者',
    '<p>扫码或轻点，看新场景和实车展示</p>' +
    '<div class="profiles">' +
      '<div>' + code('抖音', douyinAction, social.douyinLink, social.douyinQR) +
        '<button data-do="douyin" title="复制抖音号" aria-label="复制抖音号 ' + social.douyin + '">' +
          social.douyin + icon('copy') + '</button></div>' +
      '<div>' + code(redbook, '扫码看主页', social.xiaohongshu, social.xiaohongshuQR) +
        '<a target="_blank" rel="noopener noreferrer" href="' + escapeText(social.xiaohongshu) + '">' +
          '打开主页' + icon('external') + '</a></div>' +
    '</div>'
  );
}
async function copy(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
    toast(msg);
  } catch {
    const input = document.createElement('input');
    input.value = text;
    input.readOnly = true;
    $('#contents').append(input);
    input.focus();
    input.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    if (ok) input.remove();
    toast(ok ? msg : '请长按选中的文字复制');
  }
}
function share() {
  const i = shown(),
    s = scenes[i];
  const link = i === 0 ? 'https://xmas.gameapi.cloud/' : publicURL(s.slug);
  dialog(
    'share',
    '分享「' + s.title + '」',
    '<p>驻车后，在车机浏览器输入</p><div id="scene-url" role="textbox" aria-readonly="true" aria-label="场景网址" tabindex="0">' +
      escapeText(link).replace('#', '<wbr>#') +
      '</div><div class="social"><button data-do="copy">' +
      icon('copy') +
      '复制网址</button><a download="' +
      s.slug +
      '.html" href="' +
      url(i) +
      '">' +
      icon('download') +
      '下载 HTML</a></div><small>更多场景可访问 html.gameapi.cloud</small><hr>' +
      '<button class="follow" data-do="author">扫码关注作者' + icon('right') + '</button>' +
      '<div class="social"><button data-do="douyin">复制抖音号</button><a target="_blank" rel="noopener noreferrer" href="' +
      escapeText(social.xiaohongshu) + '">' + redbook + '主页 ↗</a></div>'
  );
}
function initUI() {
  $('#dots').innerHTML = heroSlides
    .map((i) => '<button data-feature="' + i + '" aria-label="预览' + escapeText(scenes[i].title) + '"></button>')
    .join('');
  $('#filters').innerHTML = ['全部场景', ...new Set(scenes.map((s) => s.category))]
    .map((c) => '<button data-category="' + escapeText(c) + '">' + escapeText(c) + '</button>')
    .join('');
  paint();
  feature(0);
  filterCards();
  syncFull();
  shelf.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('resize', updateArrows);
  let down;
  $('#feature').addEventListener('pointerdown', (e) => {
    if (!e.target.closest('button')) down = [e.clientX, e.clientY];
  });
  $('#feature').addEventListener('pointercancel', () => (down = null));
  $('#feature').addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down[0],
      dy = e.clientY - down[1];
    down = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) shiftFeature(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 8) enter(featured);
  });
  const sky = $('#snow'),
    ctx = sky.getContext('2d');
  const dots = Array.from({ length: 96 }, (_, i) => [(i * 0.618) % 1, (i * 17.43) % 1, (i ** 2 * 0.017) % 1]);
  let last = -100;
  function dust(t) {
    requestAnimationFrame(dust);
    if (t - last < 48) return;
    last = t;
    if (current >= 0 || document.hidden) return;
    const w = sky.clientWidth,
      h = sky.clientHeight;
    if (sky.width !== w || sky.height !== h) {
      sky.width = w;
      sky.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    if (featured !== 0 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    ctx.fillStyle = 'white';
    for (const [x, y, z] of dots) {
      ctx.globalAlpha = 0.2 + z * 0.5;
      ctx.beginPath();
      ctx.arc(
        w * x + 9 * Math.sin(t * 0.00045 + y * 43),
        ((y + t * 0.000031 * (1 + z)) % 1) * h,
        z * 1.6 + 0.45,
        0,
        2 * Math.PI
      );
      ctx.fill();
    }
  }
  requestAnimationFrame(dust);
}
