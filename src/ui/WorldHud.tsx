import { useEffect, useState } from "react";
import {
  worldState as s,
  roads,
  landmarks,
  checkpoints,
  airRoute,
} from "../game/openworld/data";
export function WorldHud() {
  const [, refresh] = useState(0);
  const [map, setMap] = useState(false);
  useEffect(() => {
    const id = setInterval(() => refresh((n) => n + 1), 400);
    return () => clearInterval(id);
  }, []);
  return (
    <aside
      className={"world-nav " + (map ? "expanded" : "")}
      aria-label="World navigation"
    >
      <button onClick={() => setMap(!map)} aria-expanded={map}>
        MAP · {s.region}
      </button>
      <small>
        {s.surface.toUpperCase()} · DISCOVERED {s.discovered.size}/11 · GATES{" "}
        {s.ground} · AIR {s.air}
      </small>
      <svg
        viewBox="-800 -800 1600 1600"
        aria-label="World map with roads and player"
      >
        <rect x="-800" y="-800" width="1600" height="1600" fill="#83c9a0" />
        {roads.map((r) => (
          <polyline
            key={r.id}
            points={r.points.map((p) => p.join(",")).join(" ")}
            fill="none"
            stroke="#344f68"
            strokeWidth="22"
          />
        ))}
        {landmarks.map((l) => (
          <g key={l.id}>
            <circle
              cx={l.x}
              cy={l.z}
              r="20"
              fill={s.discovered.has(l.id) ? "#ffd36a" : "#fff0be"}
            />
            {map && (
              <text x={l.x + 25} y={l.z} fontSize="36">
                {l.name}
              </text>
            )}
          </g>
        ))}
        <circle
          cx={checkpoints[s.ground % checkpoints.length].x}
          cy={checkpoints[s.ground % checkpoints.length].z}
          r="28"
          fill="none"
          stroke="#ff704f"
          strokeWidth="10"
        />
        <circle
          cx={airRoute[s.air % airRoute.length].x}
          cy={airRoute[s.air % airRoute.length].z}
          r="35"
          fill="none"
          stroke="#62e6ef"
          strokeWidth="10"
        />
        <circle
          cx={s.x}
          cy={s.z}
          r="25"
          fill="#173f59"
          stroke="white"
          strokeWidth="10"
        />
      </svg>
      {map && (
        <span>
          Gold: landmarks · Coral: next ground gate · Cyan: next air gate
          <br />
          Sectors {s.active} · Loading {s.pending} · Fallbacks {s.failed}
          <br />
          Find all six landmarks · {s.collectibles.size}/6 markers
        </span>
      )}
      {s.warning && <strong role="status">{s.warning}</strong>}
    </aside>
  );
}
