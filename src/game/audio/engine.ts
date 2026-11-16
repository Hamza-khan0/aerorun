import { worldState } from "../openworld/data";
import { vehiclePose as p } from "../vehicle/state";
import { drivingSettings as settings } from "../settings/settings";
let context: AudioContext | null = null,
  engine: OscillatorNode | null = null,
  engineGain: GainNode | null = null,
  master: GainNode | null = null,
  noise: AudioBuffer | null = null;
let lastPhase = "driving";
let active = false,
  lastCollision = 0,
  lastLanding = 0,
  lastBoost = false;
function burst(
  frequency: number,
  duration: number,
  volume: number,
  noisy = false,
) {
  if (!context || !master || !noise) return;
  const now = context.currentTime,
    gain = context.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  gain.connect(master);
  if (noisy) {
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = frequency;
    source.connect(filter);
    filter.connect(gain);
    source.start();
    source.stop(now + duration);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  } else {
    const source = context.createOscillator();
    source.type = "sine";
    source.frequency.setValueAtTime(frequency, now);
    source.frequency.exponentialRampToValueAtTime(
      frequency * 0.45,
      now + duration,
    );
    source.connect(gain);
    source.start();
    source.stop(now + duration);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
  }
}
export const drivingAudio = {
  async start() {
    try {
      if (!context) {
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = 0;
        master.connect(context.destination);
        engine = context.createOscillator();
        engine.type = "sawtooth";
        const filter = context.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 650;
        engineGain = context.createGain();
        engineGain.gain.value = 0.025;
        engine.connect(filter);
        filter.connect(engineGain);
        engineGain.connect(master);
        engine.start();
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      await context.resume();
    } catch {
      /* Audio support is optional. */
    }
  },
  setActive(value: boolean) {
    active = value;
    if (value && context) void context.resume().catch(() => {});
    if (!value && context && master) {
      master.gain.setTargetAtTime(0, context.currentTime, 0.03);
      void context.suspend().catch(() => {});
    }
  },
  dispose() {
    void context?.close().catch(() => {});
    context = null;
    master = null;
    engine = null;
    engineGain = null;
    noise = null;
  },
  status() {
    return context?.state ?? "uninitialized";
  },
};

export function tickAudio() {
  if (!active || !context || context.state !== "running" || !master || !engine)
    return;
  const now = context.currentTime;
  master.gain.setTargetAtTime(settings.volume, now, 0.1);
  if (settings.volume === 0) return;
  engineGain?.gain.setTargetAtTime(
    0.012 + p.throttle * 0.025 + Math.abs(p.speed) * 0.0004,
    now,
    0.1,
  );
  engine.frequency.setTargetAtTime(
    38 + Math.abs(p.speed) * 5 + p.throttle * 35 + p.jetPower * 70,
    now,
    0.08,
  );
  if (Math.random() < 0.02)
    burst(
      worldState.sound === "tunnel"
        ? 90
        : worldState.sound === "city"
          ? 420
          : 1100,
      0.35,
      0.003,
      true,
    );
  if (p.drifting) burst(2000, 0.12, 0.025, true);
  else if (p.braking && Math.abs(p.speed) > 2) burst(1400, 0.1, 0.014, true);
  else if (Math.abs(p.speed) > 3 && p.contacts > 0)
    burst(350, 0.12, Math.min(0.025, Math.abs(p.speed) * 0.001), true);
  if (p.boosting && !lastBoost) burst(450, 0.4, 0.09, true);
  if (p.landingCount !== lastLanding) burst(170, 0.18, 0.12, true);
  if (p.collisionSerial !== lastCollision) burst(110, 0.2, 0.18, true);
  if (p.flightPhase !== lastPhase) {
    if (p.flightPhase === "deploying" || p.flightPhase === "retracting")
      burst(800, 0.35, 0.08, true);
    if (p.flightPhase === "takeoff") burst(350, 0.5, 0.12, true);
    lastPhase = p.flightPhase;
  }
  if (p.jetPower > 0.1)
    burst(900 + Math.abs(p.speed) * 25, 0.12, 0.025 + p.jetPower * 0.02, true);
  lastBoost = p.boosting;
  lastLanding = p.landingCount;
  lastCollision = p.collisionSerial;
}
