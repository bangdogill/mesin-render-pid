import * as THREE from 'three';

export const Easing = {
  linear: t => t,
  easeInOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeOutCubic: t => 1 - Math.pow(1 - t, 3),
  easeInCubic: t => t * t * t,
  easeOutBack: t => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  springOvershoot: t => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.exp(-6 * t) * Math.cos(10 * t);
  },
  heavyImpact: t => {
    if (t < 0.7) return Math.pow(t / 0.7, 2);
    const b = (t - 0.7) / 0.3;
    return 1 - Math.sin(b * Math.PI) * 0.08;
  }
};

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function segmentProgress(time, start, end, easeFn = Easing.easeInOutCubic) {
  if (end <= start) return time >= end ? 1 : 0;
  const raw = clamp01((time - start) / (end - start));
  return easeFn(raw);
}

export function lerpVec3(out, a, b, t) {
  out.set(
    THREE.MathUtils.lerp(a[0], b[0], t),
    THREE.MathUtils.lerp(a[1], b[1], t),
    THREE.MathUtils.lerp(a[2], b[2], t)
  );
  return out;
}

/**
 * Deterministic timeline engine supporting both real-time playback and
 * exact frame-stepped seeking (seek(seconds) / setFrame(frame, fps)).
 */
export class TimelineController {
  constructor(duration = 12.0) {
    this.duration = duration;
    this.time = 0;
    this.playing = true;
    this.loop = true;
    this.updaters = [];
  }

  onUpdate(fn) {
    this.updaters.push(fn);
    return this;
  }

  clear() {
    this.updaters = [];
  }

  seek(timeSeconds) {
    this.time = this.loop
      ? ((timeSeconds % this.duration) + this.duration) % this.duration
      : Math.max(0, Math.min(this.duration, timeSeconds));
    for (const fn of this.updaters) {
      fn(this.time, this.duration);
    }
  }

  setFrame(frameIndex, fps = 30) {
    this.playing = false;
    this.seek(frameIndex / fps);
  }

  step(dt) {
    if (!this.playing) return;
    this.seek(this.time + dt);
  }
}
