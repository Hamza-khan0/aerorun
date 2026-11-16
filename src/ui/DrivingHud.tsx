import { useEffect, useState } from "react";
import { vehiclePose, recovery } from "../game/vehicle/state";
export function DrivingHud() {
  const [data, setData] = useState(() => ({ ...vehiclePose }));
  const [debug, setDebug] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setData({ ...vehiclePose }), 100);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      <div className="driving-hud">
        <span className="gear">
          {data.speed < -0.3 ? "R" : Math.abs(data.speed) < 0.3 ? "N" : "D"}
        </span>
        <strong>{Math.round(Math.abs(data.speed) * 3.6)}</strong>
        <small>KM/H</small>
        <div className="input-lights">
          <span className={data.throttle > 0.05 ? "lit" : ""}>THROTTLE</span>
          <span className={data.brake ? "lit" : ""}>BRAKE</span>
        </div>
      </div>
      <div className="recovery-tools">
        <button onClick={() => recovery.request()}>
          ↺ RESET <small>R</small>
        </button>
        <button aria-pressed={debug} onClick={() => setDebug((v) => !v)}>
          DIAGNOSTICS
        </button>
      </div>
      {debug && (
        <output className="driving-debug">
          VELOCITY {data.speed.toFixed(2)} m/s
          <br />
          STEER {((data.steer * 180) / Math.PI).toFixed(1)}°<br />
          WHEEL CONTACT {data.contacts}/4
          <br />
          THROTTLE {Math.round(data.throttle * 100)}%
        </output>
      )}
    </>
  );
}
