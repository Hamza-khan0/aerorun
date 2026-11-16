import {
  Component,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { GameCanvas, type Metrics } from "./game/rendering/GameCanvas";
import { controls, keys, type Action } from "./game/input/controls";
import type { Quality } from "./game/config";
import "./index.css";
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
function Touch({ action, children }: { action: Action; children: ReactNode }) {
  return (
    <button
      aria-label={action}
      className={`touch ${action}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        controls.set(`touch-${e.pointerId}`, action, true);
      }}
      onPointerUp={(e) => controls.set(`touch-${e.pointerId}`, action, false)}
      onPointerCancel={(e) =>
        controls.set(`touch-${e.pointerId}`, action, false)
      }
      onLostPointerCapture={(e) =>
        controls.set(`touch-${e.pointerId}`, action, false)
      }
    >
      {children}
    </button>
  );
}
export default function App() {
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
    <main className={`app ${status === "playing" ? "playing" : ""}`}>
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
          <small>DRIVING / 02</small>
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
      {status === "loading" && (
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
                Made to drive.
                <br />
                <em>Born to fly.</em>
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
              setStatus("playing");
              (document.activeElement as HTMLElement)?.blur();
            }}
          >
            {status === "paused" ? "RESUME SESSION" : "ENTER TEST WORLD"}{" "}
            <b>↗</b>
          </button>
          <p className="note">
            PHASE 02 · DRIVING PROTOTYPE · FLIGHT COMING LATER
          </p>
        </section>
      )}
      {settings && (
        <section className="panel">
          <p className="eyebrow">MAKE IT YOURS</p>
          <h2>Settings</h2>
          <label>
            Graphics quality
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value as Quality)}
            >
              <option value="low">Low · 1× resolution / no shadows</option>
              <option value="balanced">Balanced · up to 1.5× / shadows</option>
            </select>
          </label>
          <p>
            Low is recommended for budget Android phones. Target: 30 FPS. Camera
            controls arrive in a later phase.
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
      {status === "playing" && (
        <>
          <DrivingHud />
          <div className="session">
            <i />
            FREE DRIVE<small>VALLEY CIRCUIT / 02</small>
          </div>
          <button
            className="pause"
            aria-label="Pause game"
            onClick={() => setStatus("paused")}
          >
            Ⅱ
          </button>
          <div className="help">
            W / ↑ DRIVE · S / ↓ REVERSE · SPACE BRAKE · R RESET
          </div>
          <div className="touches">
            <div>
              <Touch action="left">←</Touch>
              <Touch action="right">→</Touch>
            </div>
            <div>
              <Touch action="reverse">REV ↓</Touch>
              <Touch action="brake">BRAKE</Touch>
              <Touch action="accelerate">GO ↑</Touch>
            </div>
          </div>
        </>
      )}
      <footer>
        <div className="caption">
          02 / VALLEY CIRCUIT<small>FIND YOUR LINE</small>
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
