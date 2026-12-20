// Every scene accepts the same 0..1 signal. Changing its source never navigates.
let camera = null, manualUntil = 0, previewFrame = 0, previewOnLoad = -1;
const spread = $('#spread');
function showSpread(value) {
  const percent = Math.round(Math.max(0, Math.min(1, value)) * 100);
  spread.value = String(percent);
  spread.style.setProperty('--amount', percent + '%');
}
function stopPreview() {
  cancelAnimationFrame(previewFrame);
  previewFrame = 0;
  previewOnLoad = -1;
  manualUntil = 0;
}
function manualOverride() {
  stopPreview();
  manualUntil = performance.now() + 1400;
  if (camera) camera.last = null;
}
function setSpread(value) {
  if (!frame) return;
  manualOverride();
  showSpread(value);
  eventForScene('set-openness', value);
  reveal();
}
spread.addEventListener('input', () => setSpread(Number(spread.value) / 100));
spread.addEventListener('pointerdown', () => {
  manualOverride();
  reveal();
});
function previewSpread() {
  stopPreview();
  const start = performance.now();
  const initial = Number(spread.value) / 100;
  const ease = (x) => .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  function tick(now) {
    const t = (now - start) / 1000;
    const amount = initial * (1 - ease(t / .6)) + ease((t - .65) / 2.05) - ease((t - 4) / 1.9);
    eventForScene('set-openness', amount);
    if (t < 6) previewFrame = requestAnimationFrame(tick);
    else {
      previewFrame = 0;
      reveal();
    }
  }
  previewFrame = requestAnimationFrame(tick);
}
function exampleIndex() {
  return current >= 0 ? current : scenes.findIndex(s => s.slug === 'neon-rain');
}
function gesturePanel() {
  stopPreview();
  const item = scenes[exampleIndex()];
  const cameraOK = !local && navigator.mediaDevices?.getUserMedia && window.WebAssembly;
  const before = item.slug === 'holy-night' ? 'closed-holy-night' : item.slug;
  dialog(
    'gesture',
    '手势互动',
    '<div class="hand-pair">' +
      '<figure><img src="assets/' + before + '.webp" alt=""><figcaption>收拢 · ' + escapeText(item.closed) + '</figcaption></figure>' +
      '<figure><img src="assets/open-' + item.slug + '.webp" alt=""><figcaption>张开 · ' + escapeText(item.open) + '</figcaption></figure>' +
    '</div>' +
    '<p>' + (item.slug === 'neon-rain' ?
      '在「雨夜霓虹」里，张开五指俯瞰全城，慢慢握拳回到街道。' :
      '在「' + escapeText(item.title) + '」里，面向镜头张开五指，再慢慢握拳。') +
    '手掌半开，画面停在中间。</p>' +
    '<p>也可双指张合，或拖动底部滑杆。</p>' +
    (cameraOK
      ? '<small>驻车时使用，首次加载约&nbsp;9&nbsp;MB。仅在本机识别，不录制或上传画面。退出播放或切到后台即关闭摄像头。</small>'
      : '<small>当前环境无法开启摄像头，可用双指张合体验。</small>') +
    '<div class="social hands-actions">' +
      '<button data-do="previewHands">' + icon('play') + (local ? '打开场景' : '看演示') + '</button>' +
      (cameraOK ? '<button data-do="camera" class="primary">' + icon('palm') +
        (camera ? '关闭摄像头' : '开启手势识别') + '</button>' : '') +
    '</div>'
  );
}
function tryHands(useCamera) {
  const index = exampleIndex();
  dismiss();
  stopCamera();
  stopPreview();
  if (current < 0 || !frame) enter(index);
  if (useCamera) trackHands();
  else if (frame) previewSpread();
  else previewOnLoad = index;
}
function startCamera() {
  if (camera) { dismiss(); stopCamera(); }
  else tryHands(true);
}
function stopCamera() {
  const s = camera;
  camera = null;
  if (s) {
    clearTimeout(s.timer);
    clearTimeout(s.timeout);
    s.stream?.getTracks().forEach(t => t.stop());
    s.video.pause();
    s.video.srcObject = null;
    s.cancel.abort();
    s.tracker?.close();
  }
  $('#cam').hidden = true;
  $('#cam').classList.remove('tracked');
}
async function trackHands() {
  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  const session = { video, cancel: new AbortController(), last: null, seen: 0 };
  camera = session;
  const active = () => camera === session && !document.hidden && current >= 0;
  const indicator = $('#cam');
  function status(message, tracked = false) {
    indicator.hidden = false;
    indicator.classList.toggle('tracked', tracked);
    const label = indicator.querySelector('span');
    if (label.textContent !== message) label.textContent = message;
  }
  function fail(message) {
    if (camera !== session) return;
    stopCamera();
    toast(message);
    if (current >= 0) reveal();
  }
  function timeout(delay, msg) {
    clearTimeout(session.timeout);
    session.timeout = setTimeout(() => fail(msg), delay);
  }
  status('正在加载手势识别');
  timeout(75000, '手势加载超时，可用双指张合');
  try {
    const { createHandTracker } = await import('./scripts/hands.js');
    if (!active()) return;
    session.tracker = await createHandTracker(session.cancel.signal);
    if (!active()) return;
    status('等待摄像头授权');
    timeout(30000, '摄像头未响应，可用双指张合');
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15 } },
      audio: false,
    });
    if (!active()) {
      stream.getTracks().forEach(t => t.stop());
      return;
    }
    session.stream = stream;
    stream.getVideoTracks()[0].onended = () => fail('摄像头已断开');
    video.srcObject = stream;
    await video.play();
    if (!active()) return;
    clearTimeout(session.timeout);
    status('请举起一只手');
    function sample() {
      if (!active()) return;
      const now = performance.now();
      if (layer.hidden && frame && now > manualUntil) {
        try {
          const n = session.tracker.detect(video, now);
          if (n != null) {
            session.seen = now;
            const value = n < .075 ? 0 : n > .925 ? 1 : n;
            if (session.last === null || Math.abs(value - session.last) > .034 ||
                ((value === 0 || value === 1) && value !== session.last)) {
              eventForScene('set-openness', value);
              session.last = value;
            }
            status('手势 ' + Math.round(session.last * 100) + '%', true);
          } else if (now - session.seen > 650) {
            // Hold the composition if the hand disappears instead of snapping shut.
            status('请举起一只手');
            session.last = null;
          }
        } catch {
          fail('识别中断，可用双指张合');
          return;
        }
      }
      session.timer = setTimeout(sample, Math.max(50, 94 - (performance.now() - now)));
    }
    sample();
  } catch (e) {
    fail(!session.tracker ? '手势模型加载失败或设备不支持，可用双指张合' :
      e.name === 'NotAllowedError' ? '未获得摄像头权限，可用双指张合' : '摄像头不可用，可用双指张合');
  }
}
