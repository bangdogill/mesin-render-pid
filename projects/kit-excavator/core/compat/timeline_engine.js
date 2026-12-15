// core_compat/timeline_engine.js
// Deterministic Timeline & Physics-Weighted Easing Engine
// Designed for zero-drift frame-stepped rendering via seekTo(t)

export const Easing = {
  linear: (t) => t,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeInCubic: (t) => t * t * t,
  easeOutBack: (t, s = 1.45) => {
    const c3 = s + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  },
  springDamp: (t, freq = 2.6, decay = 4.5) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.exp(-decay * t) * Math.cos(freq * Math.PI * 2 * t);
  },
  smoothStep: (edge0, edge1, x) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  },
};

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Evaluates a sorted keyframe track [{ t, v, ease }] deterministically at timeSec.
 */
export function evaluateTrack(keyframes, timeSec) {
  if (!keyframes || keyframes.length === 0) return 0;
  if (timeSec <= keyframes[0].t) return keyframes[0].v;
  const last = keyframes[keyframes.length - 1];
  if (timeSec >= last.t) return last.v;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i];
    const k1 = keyframes[i + 1];
    if (timeSec >= k0.t && timeSec <= k1.t) {
      const span = Math.max(1e-6, k1.t - k0.t);
      const raw = (timeSec - k0.t) / span;
      const easeFn = Easing[k1.ease] || Easing.easeInOutCubic;
      return lerp(k0.v, k1.v, easeFn(clamp01(raw)));
    }
  }
  return last.v;
}

export class DeterministicTimeline {
  constructor(fps = 30, duration = 12) {
    this.fps = fps;
    this.duration = duration;
    this.updatables = [];
  }

  register(fn) {
    this.updatables.push(fn);
  }

  seekTo(timeSec) {
    const clamped = Math.max(0, Math.min(this.duration, timeSec));
    for (const fn of this.updatables) {
      fn(clamped);
    }
    return clamped;
  }

  seekFrame(frameIndex) {
    return this.seekTo(frameIndex / this.fps);
  }
}
