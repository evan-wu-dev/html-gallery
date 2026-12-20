// Each hosted scene is a standalone HTML file. Keep only the active one alive.
let frame = null,
  pending = null,
  hideTimer,
  sound = false,
  fromGallery = false;
function reveal() {
  clearTimeout(hideTimer);
  player.classList.remove('quiet');
  hideTimer = setTimeout(() => {
    if (!layer.hidden || (!frame && !$('.loader').disabled) || player.querySelector('button:focus-visible')) return;
    player.classList.add('quiet');
  }, 3900);
}
function eventForScene(name, detail) {
  if (!frame) return;
  const w = frame.contentWindow;
  w.dispatchEvent(new w.CustomEvent('scene:' + name, { detail }));
}
function effect() {
  if (current < 0) return enter(featured);
  if (current === 0) frame?.contentWindow.wish?.();
  else eventForScene('action');
}
function setSound(enabled) {
  if (!frame) return;
  if (enabled && !window.AudioContext && !window.webkitAudioContext) return toast('此浏览器不支持场景音效');
  const w = frame.contentWindow;
  if (current === 0) {
    const toggle = w.document.querySelector('#music');
    if (toggle && toggle.getAttribute('aria-pressed') !== String(enabled)) toggle.click();
  } else eventForScene('sound', enabled);
  soundUI(enabled);
}
function soundUI(enabled) {
  sound = enabled;
  bindButtons('sound', (b) => {
    b.setAttribute('aria-pressed', String(enabled));
    b.setAttribute('aria-label', enabled ? '关闭声音' : '开启声音');
    b.querySelector('i').innerHTML = icon(enabled ? 'sound' : 'mute');
  });
}
function teardown() {
  stopPreview();
  pending?.abort();
  pending = null;
  if (frame) {
    if (sound) setSound(false);
    frame.remove();
    frame = null;
  }
  $('#stage').replaceChildren();
  clearTimeout(hideTimer);
}
function leave(historyChange = false) {
  if (current < 0) return;
  dismiss();
  stopCamera();
  teardown();
  current = -1;
  player.hidden = true;
  $('#gallery').inert = false;
  document.body.classList.remove('immersive');
  if (!historyChange) {
    if (fromGallery && history.state?.park) history.back();
    else history.replaceState(null, '', location.pathname + location.search);
  }
  fromGallery = false;
  favUI();
}
function linkScene(i) {
  const hash = '#' + scenes[i].slug;
  if (location.hash !== hash) {
    if (current < 0) {
      history.pushState({ park: true }, '', hash);
      fromGallery = true;
    } else history.replaceState({ park: fromGallery }, '', hash);
  }
}
function step(stepBy) {
  if (current < 0) return shiftFeature(stepBy);
  enter((current + stepBy + scenes.length) % scenes.length);
}
function attachTouch(w, scene) {
  let points = new Map(),
    moved = false;
  const signal = (e) => {
    if (e.type === 'pointerdown') {
      if (!points.size) moved = false;
      points.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        edge: e.clientY < w.innerHeight * 0.15 || e.clientY > w.innerHeight * 0.85,
      });
      reveal();
      return;
    }
    if (e.type === 'pointermove') {
      if (e.pointerType === 'mouse') reveal();
      const p = points.get(e.pointerId);
      if (!p || moved) return;
      // The child owns two-finger gestures. Only a single edge swipe navigates.
      const dx = e.clientX - p.x;
      if (
        p.edge && points.size === 1 &&
        Math.abs(dx) > Math.max(68, w.innerWidth * 0.068) &&
        Math.abs(dx) > Math.abs(e.clientY - p.y) * 1.6
      ) {
        moved = dx < 0 ? 1 : -1;
      }
    } else {
      points.delete(e.pointerId);
      if (e.type === 'pointercancel') moved = false;
      if (!points.size && moved) {
        const dir = moved;
        moved = false;
        // Let the browser finish the complete touch sequence before removing its target.
        setTimeout(() => {
          if (frame?.contentWindow === w) step(dir);
        }, 0);
      }
    }
  };
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((event) =>
    w.addEventListener(event, signal, { capture: true, passive: true })
  );
  w.addEventListener('keydown', keys, true);
  w.addEventListener('scene:manual', (e) => {
    if (frame?.contentWindow !== w) return;
    manualOverride();
    showSpread(e.detail);
    reveal();
  });
  w.addEventListener('scene:openness', (e) => {
    if (frame?.contentWindow === w && performance.now() > manualUntil) showSpread(e.detail);
  });
  if (scene === 0) {
    w.document.querySelector('.controls')?.removeAttribute('tabindex');
    const button = w.document.querySelector('#music');
    if (button)
      new w.MutationObserver(() => {
        if (frame?.contentWindow === w) soundUI(button.getAttribute('aria-pressed') === 'true');
      }).observe(button, { attributes: true, attributeFilter: ['aria-pressed'] });
  }
}
async function enter(i, viaHistory = false) {
  if (!scenes[i]) return;
  dismiss();
  if (local) {
    location.assign(url(i));
    return;
  }
  if (!viaHistory) linkScene(i);
  teardown();
  current = i;
  player.hidden = false;
  $('#gallery').inert = true;
  document.body.classList.add('immersive');
  const s = scenes[i],
    loader = $('.loader');
  $('#playing').textContent = s.title;
  $('#hint').textContent = s.hint;
  $('[data-do="gather"]').textContent = s.closed;
  $('[data-do="expand"]').textContent = s.open;
  $('#spread').setAttribute('aria-label', s.title + '，从' + s.closed + '到' + s.open);
  showSpread(0);
  $('#stage').style.background = 'center / cover no-repeat url("pages/' + s.slug + '/preview.jpg")';
  bindButtons('sound', (b) => (b.disabled = true));
  loader.hidden = false;
  loader.disabled = true;
  loader.textContent = '正在加载画面…';
  favUI();
  reveal();
  const task = new AbortController();
  pending = task;
  const timer = setTimeout(() => task.abort(), 20000);
  try {
    const response = await fetch(url(i), { signal: task.signal });
    if (!response.ok) throw Error('Scene unavailable');
    const html = await response.text();
    if (task !== pending) return;
    if (!/<canvas[ >]/i.test(html)) throw Error('Scene incomplete');
    const child = document.createElement('iframe');
    child.title = s.title;
    child.allow = 'autoplay';
    child.style.opacity = 0;
    child.onload = () => {
      if (task !== pending || !child.contentWindow) return;
      frame = child;
      bindButtons('sound', (b) => (b.disabled = false));
      attachTouch(child.contentWindow, i);
      child.style.opacity = 1;
      loader.hidden = true;
      if (camera) camera.last = null;
      if (previewOnLoad === i) previewSpread();
      reveal();
    };
    // Only local, committed entries can appear in the manifest.
    child.srcdoc =
      i === 0 ? html.replace('</head>', '<style>.controls{display:none!important}</style></head>') : html;
    $('#stage').append(child);
  } catch (e) {
    if (task !== pending) return;
    stopCamera();
    loader.textContent = '加载失败，轻点重试';
    loader.disabled = false;
    player.classList.remove('quiet');
    clearTimeout(hideTimer);
  } finally {
    clearTimeout(timer);
  }
}
function route() {
  const i = scenes.findIndex((s) => s.slug === location.hash.slice(1));
  if (i < 0) leave(true);
  else if (i !== current) enter(i, true);
}
function keys(e) {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.id === 'spread') return;
  if (current < 0 && ['ArrowUp','ArrowDown'].includes(e.key)) return;
  if (!layer.hidden) {
    if (e.key === 'Escape') dismiss();
    return;
  }
  if (e.target.closest?.('input, button, a') && [' ', 'Enter'].includes(e.key)) return;
  const fn = {
    Escape: () => leave(),
    ArrowRight: () => step(1),
    ArrowLeft: () => step(-1),
    ArrowUp: () => setSpread(Number($('#spread').value) / 100 + .1),
    ArrowDown: () => setSpread(Number($('#spread').value) / 100 - .1),
    ' ': effect,
    f: toggleFull,
    m: () => setSound(!sound),
  }[e.key];
  if (!fn) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (current >= 0) reveal();
  fn();
}
window.addEventListener('keydown', keys, true);
window.addEventListener('hashchange', route);
document.addEventListener('pointermove', (e) => {
  if (current >= 0 && e.pointerType === 'mouse') reveal();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopCamera();
    stopVoice();
    if (sound) setSound(false);
    if (view === 'voice') dismiss();
  }
});
window.addEventListener('pagehide', () => {
  stopCamera();
  stopVoice();
});
