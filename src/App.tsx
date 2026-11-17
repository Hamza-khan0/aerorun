import { CameraControls } from "./ui/CameraControls";
import { WorldHud } from "./ui/WorldHud";
import {
  Component,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { GameCanvas, type Metrics } from "./game/rendering/GameCanvas";
import { controls, keys } from "./game/input/controls";
import type { Quality } from "./game/config";
import "./index.css";
import { DrivingSettings } from "./ui/DrivingSettings";
import { DrivingSound } from "./game/audio/DrivingSound";
import { drivingAudio } from "./game/audio/engine";
import { useDrivingSettings } from "./game/settings/settings";
import { AssetStatus } from "./ui/AssetStatus";
import { HybridControls } from "./ui/HybridControls";
import { DrivingHud } from "./ui/DrivingHud";
import { recovery } from "./game/vehicle/state";
type Status = "loading" | "menu" | "playing" | "paused" | "error";
class Boundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function App() {
  const preferences = useDrivingSettings();
  const [status, setStatus] = useState<Status>("loading");
  const [settings, setSettings] = useState(false);
  const [quality, setQuality] = useState<Quality>("low");
  const [metrics, setMetrics] = useState<Metrics>({ fps: 0, ms: 0 });
  const ready = useCallback(
    () => setStatus((s) => (s === "loading" ? "menu" : s)),
    [],
  );
  const error = useCallback(() => setStatus("error"), []);
  useEffect(() => {
    controls.clear();
    const down = (e: KeyboardEvent) => {
      if (e.code === "KeyR" && status === "playing") {
        recovery.request();
        return;
      }
      if (e.code === "Escape" && !e.repeat && !settings) {
        if (status === "paused") void drivingAudio.start();
        setStatus((s) =>
          s === "playing" ? "paused" : s === "paused" ? "playing" : s,
        );
        return;
      }
      if (keys[e.code] && status === "playing") {
        e.preventDefault();
        controls.set(e.code, keys[e.code], true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (keys[e.code]) controls.set(e.code, keys[e.code], false);
    };
    const interrupt = () => {
      controls.clear();
      setStatus((s) => (s === "playing" ? "paused" : s));
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", interrupt);
    document.addEventListener("visibilitychange", interrupt);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", interrupt);
      document.removeEventListener("visibilitychange", interrupt);
      controls.clear();
    };
  }, [status, settings]);
  return (
    <main
      className={`app ${status === "playing" ? "playing" : ""} ${preferences.leftHanded ? "left-handed" : ""}`}
    >
      <AssetStatus />
      <DrivingSound playing={status === "playing"} />
      <Boundary onError={error}>
        <GameCanvas
          active={status === "playing"}
          quality={quality}
          onReady={ready}
          onMetrics={setMetrics}
          onError={error}
        />
      </Boundary>
      <div className="shade" />
      <header className="topbar">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setStatus("menu");
          }}
        >
          <strong className="mark">↗</strong> AERORUN{" "}
          <small>SUNSKIP VALLEY</small>
        </a>
        <span>
          <i /> LOCAL SESSION{" "}
          <button
            onClick={() => {
              if (status === "playing") setStatus("paused");
              setSettings(true);
            }}
          >
            SETTINGS ↗
          </button>
        </span>
      </header>
      {status === "loading" && !settings && (
        <section className="panel">
          <p className="eyebrow">PREPARING YOUR WORLD</p>
          <h2>Almost airborne.</h2>
          <progress />
          <p>Initializing scene and physics…</p>
        </section>
      )}
      {(status === "menu" || status === "paused") && !settings && (
        <section className="hero">
          <p className="eyebrow">— THE ROAD IS ONLY THE BEGINNING</p>
          <h1>
            {status === "paused" ? (
              <>
                Take a<br />
                <em>breather.</em>
              </>
            ) : (
              <>
                Chase the sun.
                <br />
                <em>Own the sky.</em>
              </>
            )}
          </h1>
          <p className="intro">
            A little road. A wide-open sky.
            <br />
            Your next adventure starts right here.
          </p>
          <button
            className="primary"
            onClick={() => {
              void drivingAudio.start();
              setStatus("playing");
              (document.activeElement as HTMLElement)?.blur();
            }}
          >
            {status === "paused" ? "RESUME SESSION" : "PLAY NOW"} <b>↗</b>
          </button>
          <p className="note">KESTREL 07 · DRIVE / TRANSFORM / FLY</p>
        </section>
      )}
      {settings && (
        <section className="panel">
          <p className="eyebrow">MAKE IT YOURS</p>
          <h2>Settings</h2>
          <DrivingSettings />
          <label>
            Graphics quality
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value as Quality)}
            >
              <option value="low">Low · mobile priority</option>
              <option value="medium">
                Medium · detailed vehicle + shadows
              </option>
              <option value="high">
                High · full scenery + up to 1.8× resolution
              </option>
            </select>
          </label>
          <p>
            Low is recommended for budget Android phones. Target: 30 FPS. Camera
            controls are optional.
          </p>
          <button className="primary" onClick={() => setSettings(false)}>
            DONE ✓
          </button>
        </section>
      )}
      {status === "error" && (
        <section className="panel" role="alert">
          <h2>Couldn't start the world.</h2>
          <p>WebGL2 is required. Try updated Chrome or reload the page.</p>
          <button className="primary" onClick={() => location.reload()}>
            RETRY ↗
          </button>
        </section>
      )}
      <CameraControls playing={status === "playing"} />
      {status === "playing" && (
        <>
          <DrivingHud />
          <WorldHud />
          <div className="session">
            <i />
            FREE DRIVE<small>SUNSKIP VALLEY</small>
          </div>
          <button
            className="pause"
            aria-label="Pause game"
            onClick={() => setStatus("paused")}
          >
            Ⅱ
          </button>
          <div className="help">
            F FLY / LAND · U/O CLIMB / DESCEND · A/D TURN · N NITRO
          </div>
          <HybridControls />
        </>
      )}
      <footer>
        <div className="caption">
          SUNSKIP VALLEY<small>FIND YOUR LINE</small>
        </div>
        <div className="metrics">
          <i />
          <b>{metrics.fps || "—"}</b> FPS / {metrics.ms || "—"} MS /{" "}
          {quality.toUpperCase()}
          {metrics.memory ? ` / ${metrics.memory} MB` : ""}
        </div>
        <div className="slogan">
          WEB-NATIVE. OPEN-WORLD.<small>NO DOWNLOAD. JUST DRIVE.</small>
        </div>
      </footer>
      <div className="orientation">↻ Rotate your phone for a wider view</div>
    </main>
  );
}
