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
      <label>
        Vehicle paint
        <select
          aria-label="Vehicle paint"
          value={s.paint}
          onChange={(e) =>
            setDrivingSetting(
              "paint",
              e.target.value as "coral" | "lagoon" | "volt",
            )
          }
        >
          <option value="coral">Sunset Coral</option>
          <option value="lagoon">Lagoon Blue</option>
          <option value="volt">Citrus Volt</option>
        </select>
      </label>
      <label className="check-setting">
        <input
          type="checkbox"
          checked={s.adaptive}
          onChange={(e) => setDrivingSetting("adaptive", e.target.checked)}
        />
        Adaptive graphics
      </label>
      <label className="check-setting">
        <input
          type="checkbox"
          checked={s.leftHanded}
          onChange={(e) => setDrivingSetting("leftHanded", e.target.checked)}
        />{" "}
        Swap control sides
      </label>
      <p className="setting-help">
        Fly / Land: F. Climb / descend: U/O. Thrust: W. Airbrake: Space. Turn:
        A/D. Pitch: I/K. Roll: Q/E. Touch flight controls switch automatically.
        Basic flight stays available when assist energy is empty.
      </p>
      {(
        [
          ["autoLevel", "Flight auto-level"],
          ["altitudeHold", "Altitude hold"],
          ["landingAssist", "Landing assistance"],
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="check-setting">
          <input
            type="checkbox"
            checked={s[key]}
            onChange={(e) => setDrivingSetting(key, e.target.checked)}
          />
          {label}
        </label>
      ))}
      <p className="setting-help">
        Hold DRIFT + steer above 18 km/h. NITRO + GO uses energy. Tap JUMP on
        the ground. In the air, GO / REV tilt the nose; arrows turn. Keyboard:
        Shift drift, N nitro, J jump, I/K pitch, Q/E roll.
      </p>
    </div>
  );
}
