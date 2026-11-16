import { worldState } from "../game/openworld/data";
import { useEffect, useState } from "react";
import { vehiclePose, recovery } from "../game/vehicle/state";
import { renderStats } from "../game/art/renderStats";
export function DrivingHud() {
  const [data, setData] = useState(() => ({ ...vehiclePose })),
    [debug, setDebug] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setData({ ...vehiclePose }), 100);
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
          <span className={data.braking ? "lit" : ""}>BRAKE</span>
        </div>
      </div>
      <div className="arcade-hud">
        <div className="nitro-label">
          NITRO <b>{Math.round(data.nitro)}%</b>
        </div>
        <meter aria-label="Nitro energy" min={0} max={100} value={data.nitro} />
        <span className="motion-status">
          {(data.flightPhase === "driving"
            ? data.motion
            : data.flightPhase
          ).toUpperCase()}
          {data.boosting ? " · BOOST" : ""}
          {data.drifting ? " · DRIFT" : ""}
        </span>
        <div className="drift-score" hidden={data.flightPhase !== "driving"}>
          {data.driftScore > 0
            ? `DRIFT +${Math.floor(data.driftScore)}`
            : `BANKED ${data.bankedDrift}`}
          <small>
            {data.driftSeconds.toFixed(1)}s ·{" "}
            {Math.round((Math.abs(data.slipAngle) * 180) / Math.PI)}° SLIP
          </small>
        </div>
      </div>
      <div
        className={`flight-hud ${data.flightPhase === "driving" ? "on-ground" : ""}`}
        data-flight-phase={data.flightPhase}
      >
        <strong>{data.flightPhase.toUpperCase()}</strong>
        <span>
          WINGS {Math.round(data.wingDeployment * 100)}% · JET{" "}
          {Math.round(data.jetPower * 100)}%
        </span>
        {data.flightPhase !== "driving" && (
          <>
            <div className="flight-readouts">
              <b>
                {Math.max(0, data.altitude).toFixed(1)}
                <small>m ALT</small>
              </b>
              <b>
                {data.verticalSpeed >= 0 ? "+" : ""}
                {data.verticalSpeed.toFixed(1)}
                <small>m/s V/S</small>
              </b>
              <b>
                {data.groundClearance.toFixed(1)}
                <small>m AGL</small>
              </b>
            </div>
            <div className="horizon" aria-label="Artificial horizon">
              <span
                style={{
                  transform: `translateY(${data.pitchAngle * 18}px) rotate(${(-data.bankAngle * 180) / Math.PI}deg)`,
                }}
              />
            </div>
            <small>
              ASSIST ENERGY {Math.round(data.flightFuel)}% · RING{" "}
              {data.checkpointIndex + 1}/4 · LAPS {data.checkpointLaps}
            </small>
          </>
        )}
        <p>{data.flightMessage}</p>
      </div>
      <div className="recovery-tools">
        <select
          aria-label="Test zone"
          defaultValue="circuit"
          onChange={(e) =>
            recovery.request(e.target.value as "circuit" | "drift" | "ramps")
          }
        >
          <option value="circuit">Circuit</option>
          <option value="drift">Drift pad</option>
          <option value="ramps">Ramp lane</option>
        </select>
        <button onClick={() => recovery.request()}>
          ↺ RESET <small>R</small>
        </button>
        <button aria-pressed={debug} onClick={() => setDebug((v) => !v)}>
          DIAGNOSTICS
        </button>
      </div>
      {debug && (
        <output className="driving-debug">
          SECTORS {worldState.active} · LOAD {worldState.pending} · FALLBACK{" "}
          {worldState.failed}
          <br />
          DRAW {renderStats.draws} · TRI{" "}
          {Math.round(renderStats.triangles / 1000)}k · RES{" "}
          {Math.round(renderStats.scale * 100)}%<br /> GEO{" "}
          {renderStats.geometries} · TEX {renderStats.textures} ·{" "}
          {renderStats.lod.toUpperCase()}
          <br /> VELOCITY {data.speed.toFixed(2)} m/s
          <br />
          STEER {((data.steer * 180) / Math.PI).toFixed(1)}°<br />
          CONTACT {data.contacts}/4 · UP {data.upY.toFixed(2)}
          <br />
          AIR {data.airSeconds.toFixed(1)}s · JUMPS {data.jumpCount}
          <br />
          LANDINGS {data.landingCount} · DRIFT {data.drift.toFixed(2)}
        </output>
      )}
    </>
  );
}
