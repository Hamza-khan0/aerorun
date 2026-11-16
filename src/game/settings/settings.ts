import { useSyncExternalStore } from "react";
export const drivingSettings = {
  steering: 1,
  camera: 1,
  effects: 0.5,
  shake: 0.35,
  volume: 0.3,
  leftHanded: false,
  paint: "coral" as "coral" | "lagoon" | "volt",
  adaptive: true,
  autoLevel: true,
  altitudeHold: true,
  landingAssist: true,
};
let snapshot = { ...drivingSettings };
const listeners = new Set<() => void>();
try {
  const saved = JSON.parse(
    localStorage.getItem("aerorun-settings-v1") ?? "null",
  );
  if (saved) {
    for (const key of [
      "steering",
      "camera",
      "effects",
      "shake",
      "volume",
    ] as const) {
      if (typeof saved[key] === "number" && Number.isFinite(saved[key]))
        drivingSettings[key] = Math.max(
          key === "steering" || key === "camera" ? 0.5 : 0,
          Math.min(
            key === "steering" || key === "camera" ? 1.5 : 1,
            saved[key],
          ),
        );
    }
    drivingSettings.leftHanded = saved.leftHanded === true;
    for (const key of ["autoLevel", "altitudeHold", "landingAssist"] as const) {
      if (typeof saved[key] === "boolean") drivingSettings[key] = saved[key];
    }
    if (["coral", "lagoon", "volt"].includes(saved.paint))
      drivingSettings.paint = saved.paint;
    if (typeof saved.adaptive === "boolean")
      drivingSettings.adaptive = saved.adaptive;
    snapshot = { ...drivingSettings };
  }
} catch {
  /* storage is optional */
}
export function setDrivingSetting<K extends keyof typeof drivingSettings>(
  key: K,
  value: (typeof drivingSettings)[K],
) {
  drivingSettings[key] = value;
  snapshot = { ...drivingSettings };
  try {
    localStorage.setItem("aerorun-settings-v1", JSON.stringify(snapshot));
  } catch {
    /* storage is optional */
  }
  listeners.forEach((fn) => fn());
}
export function useDrivingSettings() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => snapshot,
  );
}
