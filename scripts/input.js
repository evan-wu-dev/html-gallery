// One short utterance per tap. The browser owns recognition and may use
// a network service. Neither recordings nor transcripts are stored here.
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
let listening = null,
  speechTimer;
function voicePanel() {
  dialog(
    'voice',
    '语音控制',
    '<p>说场景名，例如<span class="phrase">「湖畔圣诞」</span><span class="phrase">「极光星河」</span>，也可以说<span class="phrase">「下一个」</span><span class="phrase">「上一个」</span><span class="phrase">「返回场景馆」</span>。</p>' +
      (current >= 0 ? '<p>当前可以说「' + scenes[current].action + '」「张开」「收拢」「打开声音」「静音」。</p>' : '') +
      (Speech
        ? '<small>每次只听一句。浏览器可能把音频发送至其识别服务，本站不保存录音。请在驻车时使用。</small><button id="listen" data-do="listen" class="primary">' +
          icon('mic') +
          '开始说话</button><p id="said" role="status"></p>'
        : '<p>当前浏览器不支持语音识别，可用触屏选择场景。</p>')
  );
}
function stopVoice() {
  clearTimeout(speechTimer);
  const old = listening;
  listening = null;
  if (old) {
    try {
      old.abort();
    } catch {}
  }
}
function command(raw) {
  const str = raw.replace(/[\s，。！、.,!?？]/g, '');
  if (!str) return false;
  if (current >= 0 && /张开|展开|合拢|收拢|握拳/.test(str)) {
    dismiss();
    setSpread(/张开|展开/.test(str) ? 1 : 0);
    return true;
  }
  if (/返回|退出|回到首页/.test(str)) {
    dismiss();
    leave();
    return true;
  }
  if (/下一|换一|切换场景/.test(str)) {
    dismiss();
    step(1);
    return true;
  }
  if (/上一|前一/.test(str)) {
    dismiss();
    step(-1);
    return true;
  }
  if (current >= 0 && /静音|关闭声音|关闭音乐|打开声音|开启声音|播放音乐|打开音乐/.test(str)) {
    dismiss();
    setSound(!/静音|关闭/.test(str));
    return true;
  }
  if (current >= 0 && (str.includes(scenes[current].action) || /互动|点一下/.test(str))) {
    dismiss();
    effect();
    return true;
  }
  const n = scenes.findIndex((s) => [s.title, ...s.words].some((name) => str.includes(name)));
  if (n >= 0) {
    dismiss();
    enter(n);
    return true;
  }
  if (/进入场景|播放/.test(str) && current < 0) {
    dismiss();
    enter(featured);
    return true;
  }
  return false;
}
function listen() {
  if (!Speech) return;
  function done(text) {
    stopVoice();
    if (view !== 'voice') return;
    $('#said').textContent = text;
    $('#listen').innerHTML = icon('mic') + '重新说话';
  }
  if (listening) return done('已停止聆听');
  try {
    const rec = new Speech();
    listening = rec;
    rec.lang = 'zh-CN';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      if (rec !== listening) return;
      if (!command(e.results[0][0].transcript)) done('没听懂，试试说场景名');
    };
    rec.onend = () => {
      if (rec === listening) done('没有听到指令');
    };
    rec.onerror = (e) => {
      if (rec !== listening) return;
      const hints = {
        'not-allowed': '未获得麦克风权限，可直接触屏操作',
        'service-not-allowed': '此浏览器未开放语音服务',
        'audio-capture': '没有可用的麦克风',
        network: '识别服务连接失败，请检查网络或使用触屏',
        'no-speech': '没有听到指令，请再试一次',
      };
      done(hints[e.error] || '语音服务暂不可用，仍可触屏操作');
    };
    $('#listen').innerHTML = icon('mic') + '停止聆听';
    $('#said').textContent = '正在聆听…';
    rec.start();
    speechTimer = setTimeout(() => done('本次聆听已结束'), 10000);
  } catch {
    done('无法启动语音识别，请使用触屏');
  }
}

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
