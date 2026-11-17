import { useEffect, useRef, useState } from "react";
import { controls } from "../game/input/controls";
import { vehiclePose } from "../game/vehicle/state";
import {
  observe,
  interpret,
  createFilter,
  type Observation,
} from "../game/vision/gestures";
export function CameraControls({ playing }: { playing: boolean }) {
  const [open, setOpen] = useState(false),
    [mode, setMode] = useState("hands"),
    [facing, setFacing] = useState("user"),
    [status, setStatus] = useState("Off"),
    [preview, setPreview] = useState(true),
    [debug, setDebug] = useState(false),
    [neutral, setNeutral] = useState(() => {
      try {
        return Number(localStorage.getItem("aerorun-camera-neutral")) || 0;
      } catch {
        return 0;
      }
    }),
    [angle, setAngle] = useState(0.6),
    [dead, setDead] = useState(0.08),
    [metrics, setMetrics] = useState({
      ms: 0,
      steer: 0,
      gesture: "idle",
      hz: 10,
    }),
    [ready, setReady] = useState(false);
  const video = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    worker = useRef<Worker | null>(null),
    stream = useRef<MediaStream | null>(null),
    timer = useRef<ReturnType<typeof setInterval> | null>(null),
    observation = useRef<Observation | null>(null),
    filter = useRef(createFilter()),
    calibrated = useRef(false),
    busy = useRef(false),
    session = useRef(0),
    last = useRef(0),
    lastFrame = useRef(-1),
    rate = useRef(100),
    options = useRef({ neutral, angle, dead, playing, facing });
  useEffect(() => {
    options.current = { neutral, angle, dead, playing, facing };
  }, [neutral, angle, dead, playing, facing]);
  function stop() {
    session.current++;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    worker.current?.terminate();
    worker.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    controls.release("vision", true);
    setReady(false);
    setStatus("Off · touch available");
    calibrated.current = false;
    busy.current = false;
  }
  useEffect(() => {
    const end = () => {
      if (document.hidden || !document.hasFocus()) stop();
    };
    document.addEventListener("visibilitychange", end);
    window.addEventListener("blur", end);
    return () => {
      document.removeEventListener("visibilitychange", end);
      window.removeEventListener("blur", end);
      stop();
    };
  }, []);
  useEffect(() => {
    if (!playing) controls.release("vision", true);
  }, [playing]);
  async function start() {
    stop();
    const id = session.current;
    setStatus("Requesting camera…");
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext)
        throw Error("Camera requires HTTPS and a supported browser.");
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 15, max: 20 },
        },
      });
      if (id !== session.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      media.getTracks().forEach((t) => (t.onended = () => stop()));
      video.current!.srcObject = media;
      await video.current!.play();
      if (id !== session.current) return;
      let initialized = false;
      const w = new Worker(
        new URL("../game/vision/vision.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.current = w;
      setStatus("Loading local vision model…");
      w.onerror = () => {
        stop();
        setStatus("Vision worker unavailable · use touch controls");
      };
      w.onmessage = (e) => {
        if (id !== session.current) return;
        const data = e.data;
        if (data.type === "error") {
          stop();
          setStatus("Vision failed · " + data.message);
          return;
        }
        if (data.type === "ready") {
          initialized = true;
          setReady(true);
          setStatus("Hold a neutral wheel, then CALIBRATE");
        }
        if (data.type === "result") {
          busy.current = false;
          last.current = performance.now();
          const o = observe(mode, data.landmarks);
          observation.current = o;
          const opt = options.current,
            r = interpret(
              filter.current,
              o,
              last.current,
              opt.neutral,
              opt.angle,
              opt.dead,
              opt.facing === "user",
            );
          rate.current = data.ms > 90 ? 200 : data.ms > 55 ? 125 : 100;
          setMetrics({
            ms: Math.round(data.ms),
            steer: r.steer,
            gesture: r.gesture,
            hz: Math.round(1000 / rate.current),
          });
          const ctx = canvas.current?.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, 320, 240);
            ctx.fillStyle = "#ffd36a";
            for (const p of o.points) {
              ctx.beginPath();
              ctx.arc(p.x * 320, p.y * 240, 2, 0, 7);
              ctx.fill();
            }
          }
          controls.release("vision");
          if (opt.playing && calibrated.current) {
            if (!o.valid) {
              controls.release("vision", true);
              controls.analog("vision", {
                steer: r.steer,
                throttle: 0,
                brake: 1,
              });
              setStatus("Tracking lost · brake applied; show both hands/body");
              return;
            }
            setStatus("Tracking · " + r.gesture);
            const active = r.gesture;
            controls.analog("vision", {
              steer: r.steer,
              throttle: active === "open" ? 1 : 0,
              brake: active === "fists" ? 1 : 0,
              ascend:
                vehiclePose.flightPhase !== "driving"
                  ? Math.max(0, (0.45 - o.height) * 3)
                  : 0,
              descend:
                vehiclePose.flightPhase !== "driving"
                  ? Math.max(0, (o.height - 0.65) * 3)
                  : 0,
            });
            controls.set("vision", "boost", active === "pinch");
            controls.set("vision", "handbrake", active === "oneFist");
            if (r.pulse && active === "high")
              controls.set("vision", "action", true);
            if (
              r.pulse &&
              active === "low" &&
              vehiclePose.flightPhase === "driving"
            )
              controls.set("vision", "jump", true);
          }
        }
      };
      w.postMessage({ type: "init", mode });
      let sent = 0;
      const started = performance.now();
      last.current = performance.now();
      timer.current = setInterval(() => {
        const v = video.current,
          now = performance.now();
        if (!initialized && now - started > 45000) {
          stop();
          setStatus("Model loading timed out · use touch or retry");
          return;
        }
        if (now - last.current > 1000) {
          controls.release("vision");
          if (calibrated.current && options.current.playing)
            controls.analog("vision", { steer: 0, throttle: 0, brake: 1 });
        }
        if (
          !initialized ||
          !v ||
          v.readyState < 2 ||
          busy.current ||
          now - sent < rate.current ||
          v.currentTime === lastFrame.current
        )
          return;
        busy.current = true;
        sent = now;
        lastFrame.current = v.currentTime;
        void createImageBitmap(v)
          .then((frame) => {
            if (id === session.current)
              w.postMessage({ type: "frame", frame, time: now }, [frame]);
            else frame.close();
          })
          .catch(() => {
            busy.current = false;
          });
      }, 40);
    } catch (error) {
      if (id === session.current) {
        stop();
        setStatus(String(error));
      }
    }
  }
  return (
    <div className="camera-controls">
      <button onClick={() => setOpen(!open)}>CAMERA CONTROLS</button>
      <section hidden={!open} aria-label="Camera Controls setup">
        <strong>{status}</strong>
        <p>
          Place phone on a stand. Keep both hands/upper body visible in good
          light. Frames stay on this device; models load from this site. Touch
          always works.
        </p>
        <label>
          Tracking mode
          <select
            disabled={ready}
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="hands">Two hands</option>
            <option value="pose">Body lean · seated supported</option>
          </select>
        </label>
        <label>
          Camera
          <select
            disabled={ready}
            value={facing}
            onChange={(e) => setFacing(e.target.value)}
          >
            <option value="user">Front · mirrored</option>
            <option value="environment">Rear</option>
          </select>
        </label>
        <label>
          Full steering angle
          <input
            aria-label="Full steering angle"
            type="range"
            min="0.2"
            max="1.2"
            step="0.05"
            value={angle}
            onChange={(e) => setAngle(+e.target.value)}
          />
        </label>
        <label>
          Dead zone
          <input
            type="range"
            min="0.03"
            max="0.3"
            step="0.01"
            value={dead}
            onChange={(e) => setDead(+e.target.value)}
          />
        </label>
        <video
          ref={video}
          muted
          playsInline
          style={{
            width: 160,
            display: preview ? "block" : "none",
            transform: facing === "user" ? "scaleX(-1)" : "none",
          }}
        />
        <canvas
          ref={canvas}
          width={320}
          height={240}
          style={{ display: debug ? "block" : "none", width: 160 }}
        />
        <button onClick={() => void start()}>ENABLE CAMERA</button>
        <button
          disabled={!ready}
          onClick={() => {
            const o = observation.current;
            if (!o?.valid) {
              setStatus("Show both hands or shoulders/wrists/hips first");
              return;
            }
            setNeutral(o.angle);
            try {
              localStorage.setItem("aerorun-camera-neutral", String(o.angle));
            } catch {}
            filter.current = createFilter();
            calibrated.current = true;
            setStatus("Calibrated · resume and open hands to drive");
          }}
        >
          CALIBRATE NEUTRAL
        </button>
        <button onClick={stop}>STOP CAMERA · TOUCH</button>
        <button onClick={() => setPreview(!preview)}>
          Preview {preview ? "off" : "on"}
        </button>
        <button onClick={() => setDebug(!debug)}>Diagnostics</button>
        <p>
          Turn your invisible wheel to steer. Open hands: go. Two fists: brake.
          One fist: drift. Pinch both thumbs/indexes: nitro. Hold both wrists
          high for ½ second: fly/land. Hold low: jump. In flight, raise/lower
          hands to climb/descend. Body mode: shoulder tilt steers; raised wrists
          fly/land, wrists below hips brake. Recalibrate after moving the phone.
        </p>
        <output>
          {metrics.gesture} · steer {metrics.steer.toFixed(2)} · inference{" "}
          {metrics.ms} ms · {metrics.hz} Hz
        </output>
      </section>
    </div>
  );
}
