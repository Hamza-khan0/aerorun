export const cameraConfig = { distance: 9, height: 5, smoothing: 5 };
export const physicsConfig = {
  step: 1 / 60,
  gravity: [0, -9.81, 0] as [number, number, number],
};
export type Quality = "low" | "balanced";
export const qualityPresets = {
  low: { dpr: 1, shadows: false },
  balanced: { dpr: 1.5, shadows: true },
};
