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
      (current >= 0 ? '<p>当前可以说「' + scenes[current].action + '」「打开声音」「静音」。</p>' : '') +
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
// Detect a moving region crossing the middle of a mirrored, downsampled
// frame. Discard global light shifts, brief tremors and stationary hands.
function makeWaveDetector() {
  let previous = null,
    trace = null,
    ready = 0;
  return (data, now) => {
    const before = previous;
    previous = data;
    if (!before || now < ready) return 0;
    let n = 0,
      sum = 0,
      sumY = 0;
    for (let y = 3; y < 45; y++)
      for (let x = 3; x < 77; x++) {
        const i = (80 * y + x) * 4;
        if (Math.abs(data[i + 1] - before[i + 1]) > 26 || Math.abs(data[i] - before[i]) > 32) {
          sum += x;
          sumY += y;
          n++;
        }
      }
    if (n > 1500) {
      trace = null;
      return 0;
    }
    if (n < 46) return 0;
    const x = sum / n,
      y = sumY / n;
    if (!trace || now - trace.time > 950 || now - trace.recent > 250 || Math.abs(y - trace.y) > 16) {
      trace = { x, y, time: now, last: x, recent: now, extent: 0 };
      return 0;
    }
    trace.recent = now;
    trace.extent += Math.abs(x - trace.last);
    trace.last = x;
    const dx = x - trace.x;
    if (now - trace.time > 95 && Math.abs(dx) > 28 && Math.abs(dx) > trace.extent * 0.68) {
      trace = null;
      ready = now + 1350;
      return dx < 0 ? 1 : -1;
    }
    return 0;
  };
}
let camera = null;
function stopCamera() {
  const session = camera;
  camera = null;
  if (session) {
    clearInterval(session.timer);
    clearTimeout(session.timeout);
    session.stream?.getTracks().forEach((t) => t.stop());
    session.video.pause();
    session.video.srcObject = null;
  }
  $('#cam').hidden = true;
}
function gesturePanel() {
  dialog(
    'gesture',
    '手势控制',
    '<b>触屏切换</b><p>在精选大图上左右滑动，切换预览。进入场景后，沿屏幕上边或下边横滑，或用双指横滑，切换场景。</p><hr><b>隔空挥手 · 实验功能</b><p>面向前置摄像头，手掌从一侧向另一侧大幅挥动。向左切到下一个，向右回到上一个。</p>' +
      (navigator.mediaDevices?.getUserMedia
        ? '<small>驻车后手动开启。仅在设备上判断移动方向，不录制或上传画面。切到后台或退出播放即关闭。其他大幅移动也可能触发切换。</small><button data-do="camera" class="primary">' +
          (camera ? '关闭隔空挥手' : '开启隔空挥手') +
          '</button>'
        : '<small>此浏览器未开放摄像头，触屏手势仍然可用。</small>')
  );
}
async function startCamera() {
  dismiss();
  if (camera) {
    stopCamera();
    return;
  }
  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  const session = { video };
  camera = session;
  $('#cam').hidden = false;
  session.timeout = setTimeout(() => {
    if (camera === session) {
      stopCamera();
      toast('摄像头未响应，可继续使用触屏');
    }
  }, 18000);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 192 }, frameRate: { ideal: 15 } },
      audio: false,
    });
    if (camera !== session || document.hidden) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    session.stream = stream;
    video.srcObject = stream;
    stream.getVideoTracks()[0].onended = () => {
      if (camera === session) stopCamera();
    };
    await video.play();
    clearTimeout(session.timeout);
    if (camera !== session) return;
    const small = document.createElement('canvas');
    small.width = 80;
    small.height = 48;
    const ctx = small.getContext('2d', { willReadFrequently: true }),
      wave = makeWaveDetector();
    ctx.setTransform(-1, 0, 0, 1, 80, 0);
    session.timer = setInterval(() => {
      if (video.readyState < 2 || !layer.hidden) return;
      ctx.drawImage(video, 0, 0, 80, 48);
      const dir = wave(ctx.getImageData(0, 0, 80, 48).data, performance.now());
      if (dir) step(dir);
    }, 72);
    toast('挥手已开启，向左挥手切到下一个');
  } catch {
    if (camera !== session) return;
    stopCamera();
    toast('摄像头不可用或未获授权，可继续使用触屏');
  }
}
