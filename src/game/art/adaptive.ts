/** Long windows and separate recovery thresholds prevent rapid quality oscillation. */
export function createAdaptiveState() {
  return { scale: 1, slow: 0, fast: 0, cooldown: 0 };
}
export function observeQuality(
  s: ReturnType<typeof createAdaptiveState>,
  frameMs: number,
  seconds: number,
  enabled: boolean,
) {
  if (!enabled) {
    s.scale = 1;
    s.slow = 0;
    s.fast = 0;
    return s.scale;
  }
  s.cooldown = Math.max(0, s.cooldown - seconds);
  if (frameMs > 39) {
    s.slow += seconds;
    s.fast = 0;
  } else if (frameMs < 27) {
    s.fast += seconds;
    s.slow = 0;
  } else {
    s.slow = 0;
    s.fast = 0;
  }
  if (s.slow >= 6 && s.cooldown === 0) {
    s.scale = Math.max(0.65, s.scale - 0.1);
    s.slow = 0;
    s.cooldown = 10;
  } else if (s.fast >= 18 && s.cooldown === 0) {
    s.scale = Math.min(1, s.scale + 0.05);
    s.fast = 0;
    s.cooldown = 10;
  }
  return s.scale;
}
