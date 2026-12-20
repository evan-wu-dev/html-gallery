// Shared by the player and the offline file. No camera or network access here.
(() => {
  let value = 0, target = 0, frame = 0, last = 0;
  const fingers = new Map();
  let pinch = false, before = 0, cancelling = false;
  const distance = () => {
    const [a, b] = fingers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const emit = (type, detail) => window.dispatchEvent(new CustomEvent('scene:' + type, { detail }));
  function move(t) {
    const dt = Math.min(70, t - last);
    last = t;
    value += (target - value) * (1 - Math.exp(-dt / 105));
    if (Math.abs(value - target) < 0.002) value = target;
    frame = value === target ? 0 : requestAnimationFrame(move);
    emit('openness', value);
  }
  function set(n, manual) {
    if (!Number.isFinite(n)) return;
    target = Math.max(0, Math.min(1, n));
    if (manual) emit('manual', target);
    if (!frame) {
      last = performance.now() - 16;
      frame = requestAnimationFrame(move);
    }
  }
  window.addEventListener('scene:set-openness', e => set(e.detail, false));
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('button,a,input')) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      set(target + (e.key === 'ArrowUp' ? .1 : -.1), true);
    }
  });
  function touch(e) {
    if (e.pointerType !== 'touch' || cancelling) return;
    if (e.type === 'pointerdown') {
      if (e.target.closest?.('button,a,input') || e.target.shadowRoot) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, node: e.target });
      if (fingers.size === 2) {
        pinch = true;
        before = distance();
        // Retire the first finger's tap or drag once it becomes a pinch.
        const [id, finger] = fingers.entries().next().value;
        cancelling = true;
        finger.node.dispatchEvent(new PointerEvent('pointercancel', {
          bubbles: true, pointerId: id, pointerType: 'touch', isPrimary: true
        }));
        cancelling = false;
      }
    }
    const f = fingers.get(e.pointerId);
    if (!f) return;
    if (e.type === 'pointermove') {
      f.x = e.clientX;
      f.y = e.clientY;
      if (pinch && fingers.size === 2) {
        const now = distance();
        const travel = Math.max(86, Math.min(220, .31 * Math.min(innerWidth, innerHeight)));
        set(target + (now - before) / travel, true);
        before = now;
      }
    }
    if (pinch) {
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    }
    if (e.type === 'pointerup' || e.type === 'pointercancel') {
      fingers.delete(e.pointerId);
      if (fingers.size === 2) before = distance();
      if (!fingers.size) pinch = false;
    }
  }
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    window.addEventListener(type, touch, { capture: true, passive: false });
  }
  window.addEventListener('blur', () => { fingers.clear(); pinch = false; });
})();
