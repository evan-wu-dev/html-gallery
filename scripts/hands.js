// This module is loaded on demand. Camera access belongs to the player.
import { FilesetResolver, HandLandmarker } from '../assets/hands/vision_bundle.js';

const assets = new URL('../assets/hands/', import.meta.url);
const unit = (x) => Math.max(0, Math.min(1, x));

// Use distances between the 3D hand landmarks. Ratios relative to the palm
// work for either hand and do not depend on its distance from the camera.
function openness(points) {
  if (points?.length !== 21) return null;
  function distance(i, j) {
    const a = points[i], b = points[j];
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }
  const width = distance(5, 17);
  const palm = (width + distance(0, 9)) / 2;
  if (!(width > 0 && palm > 0)) return null;

  // Index through pinky. A curled tip ends near or behind its own knuckle.
  let reach = 0;
  for (const tip of [8, 12, 16, 20]) {
    reach += unit((distance(0, tip) / distance(0, tip - 3) - 0.98) / 0.62);
  }
  // Straight fingers can still close together. Measure the width of the fan
  // and the thumb gap separately so gathering the fingertips closes the view.
  const fan = unit((distance(8, 20) / width - 0.98) / 0.69);
  const thumb = unit(((distance(4, 8) + distance(4, 12)) / (2 * palm) - 0.54) / 0.57);
  const score = (reach / 4) * (0.12 + 0.58 * fan + 0.30 * thumb);
  return Number.isFinite(score) ? unit((score - 0.14) / 0.72) : null;
}

function check(signal) {
  if (signal?.aborted) throw new DOMException('Hand tracking cancelled', 'AbortError');
}

async function download(file, signal) {
  const response = await fetch(new URL(file, assets), { signal });
  if (!response.ok) throw new Error('Failed to load ' + file + ' (' + response.status + ')');
  return response.arrayBuffer();
}

async function initialize(signal) {
  check(signal);
  if (!(await FilesetResolver.isSimdSupported())) throw new Error('Hand tracking needs WebAssembly SIMD');
  // Fetch both large files together. A local blob also supplies the correct
  // MIME type on static servers without an entry for .wasm.
  const [model, wasm] = await Promise.all([
    download('hand_landmarker.task', signal),
    download('vision_wasm_internal.wasm', signal),
  ]);
  check(signal);
  const binary = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }));
  let tracker;
  try {
    tracker = await HandLandmarker.createFromOptions({
      wasmLoaderPath: new URL('vision_wasm_internal.js', assets).href,
      wasmBinaryPath: binary,
    }, {
      baseOptions: { modelAssetBuffer: new Uint8Array(model), delegate: 'CPU' },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.5,
    });
  } finally {
    URL.revokeObjectURL(binary);
  }

  function close() {
    signal?.removeEventListener('abort', close);
    const active = tracker;
    tracker = null;
    active?.close();
  }
  signal?.addEventListener('abort', close, { once: true });
  if (signal?.aborted) {
    close();
    check(signal);
  }

  let last = -Infinity;
  return {
    detect(video, timestampMs) {
      if (!tracker || video.readyState < 2 || !Number.isFinite(timestampMs) || timestampMs <= last) return null;
      last = timestampMs;
      return openness(tracker.detectForVideo(video, timestampMs).worldLandmarks[0]);
    },
    close,
  };
}

// The runtime loader uses a global module factory during initialization.
// Serialize rapid off/on requests to keep one startup from replacing another.
let pending = Promise.resolve();
export async function createHandTracker(signal) {
  const startup = pending.then(() => initialize(signal));
  pending = startup.then(() => {}, () => {});
  return startup;
}
