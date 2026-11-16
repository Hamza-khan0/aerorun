import {
  useDrivingSettings,
  setDrivingSetting,
} from "../game/settings/settings";
export function DrivingSettings() {
  const s = useDrivingSettings();
  return (
    <div className="driving-settings">
      {(
        [
          ["steering", "Steering sensitivity", 0.5, 1.5],
          ["camera", "Camera response", 0.5, 1.5],
          ["effects", "Visual effects", 0, 1],
          ["shake", "Camera shake", 0, 1],
          ["volume", "Sound volume", 0, 1],
        ] as const
      ).map(([key, label, min, max]) => (
        <label key={key}>
          {label}
          <span>{Math.round(s[key] * 100)}%</span>
          <input
            type="range"
            min={min}
            max={max}
            step={0.05}
            value={s[key]}
            onChange={(e) => setDrivingSetting(key, Number(e.target.value))}
          />
        </label>
      ))}
      <label className="check-setting">
        <input
          type="checkbox"
          checked={s.leftHanded}
          onChange={(e) => setDrivingSetting("leftHanded", e.target.checked)}
        />{" "}
        Swap control sides
      </label>
      <p className="setting-help">
        Hold DRIFT + steer above 18 km/h. NITRO + GO uses energy. Tap JUMP on
        the ground. In the air, GO / REV tilt the nose; arrows turn. Keyboard:
        Shift drift, N nitro, J jump, I/K pitch, Q/E roll.
      </p>
    </div>
  );
}
