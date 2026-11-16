export const cameraConfig = { distance: 8.3, height: 4.1, smoothing: 5 };
export const physicsConfig = {
  step: 1 / 60,
  gravity: [0, -9.81, 0] as [number, number, number],
};
export type Quality = "low" | "medium" | "high";
export const qualityPresets = {
  low: {
    dpr: 1,
    shadows: false,
    shadowSize: 512,
    particles: 24,
    props: 40,
    view: 145,
  },
  medium: {
    dpr: 1.4,
    shadows: true,
    shadowSize: 1024,
    particles: 40,
    props: 70,
    view: 175,
  },
  high: {
    dpr: 1.8,
    shadows: true,
    shadowSize: 1024,
    particles: 64,
    props: 100,
    view: 210,
  },
};
