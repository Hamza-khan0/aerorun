import { arcadeTuning as t } from "./arcadeTuning.ts";
import type { ControlFrame } from "../input/controls.ts";
export function createArcadeState() {
  return {
    nitro: 100,
    boost: 0,
    boostLocked: false,
    drift: 0,
    slipAngle: 0,
    driftScore: 0,
    bankedDrift: 0,
    driftSeconds: 0,
    jumpHeld: false,
    jumpCooldown: 0,
    jumpCount: 0,
    airSeconds: 0,
    landingTimer: 0,
    landingCount: 0,
    impact: 0,
    collisionSerial: 0,
    maxHeight: 1.1,
    airborneTicks: 0,
    minAirUpY: 1,
    motion: "grounded" as
      "grounded" | "jumping" | "airborne" | "landing" | "recovery",
    braking: false,
    boosting: false,
    drifting: false,
  };
}
export type ArcadeState = ReturnType<typeof createArcadeState>;
/** Fixed-step resource/input transitions; physics owns actual contact and velocity. */
export function advanceArcade(
  s: ArcadeState,
  input: ControlFrame,
  speed: number,
  contacts: number,
  dt: number,
  poweredFlight = false,
) {
  const grounded = contacts >= 2,
    abs = Math.abs(speed);
  s.jumpCooldown = Math.max(0, s.jumpCooldown - dt);
  s.landingTimer = Math.max(0, s.landingTimer - dt);
  s.impact = Math.max(0, s.impact - dt * 2);
  const jump =
    !poweredFlight &&
    input.jump &&
    !s.jumpHeld &&
    grounded &&
    s.jumpCooldown === 0;
  s.jumpHeld = input.jump;
  if (jump) {
    s.jumpCount++;
    s.jumpCooldown = t.jumpCooldown;
    s.motion = "jumping";
  }
  const driftTarget =
    !poweredFlight &&
    grounded &&
    speed > t.driftMinSpeed &&
    input.handbrake > 0 &&
    Math.abs(input.steer) > 0.12
      ? 1
      : 0;
  s.drift +=
    (driftTarget - s.drift) *
    (1 - Math.exp(-(driftTarget ? t.driftResponse : t.gripRecovery) * dt));
  s.drifting = grounded && s.drift > 0.22 && abs > t.driftMinSpeed;
  if (s.nitro <= 0.01) s.boostLocked = true;
  if (!input.boost && s.nitro >= t.boostRestart) s.boostLocked = false;
  s.boosting =
    input.boost &&
    !s.boostLocked &&
    s.nitro > 0 &&
    (input.throttle > 0 || poweredFlight) &&
    speed >= -0.5 &&
    (grounded || poweredFlight) &&
    !input.brake;
  s.nitro = Math.max(
    0,
    Math.min(100, s.nitro + (s.boosting ? -t.boostDrain : t.boostRegen) * dt),
  );
  s.boost +=
    (Number(s.boosting) - s.boost) * (1 - Math.exp(-t.boostResponse * dt));
  const angle = Math.abs(s.slipAngle);
  if (s.drifting && angle > 0.07 && angle < 1.15) {
    s.driftSeconds += dt;
    s.driftScore += abs * angle * 20 * dt;
    s.nitro = Math.min(100, s.nitro + Math.min(4, angle * 4) * dt);
  } else if (s.drift < 0.12 && s.driftScore > 0) {
    s.bankedDrift += Math.floor(s.driftScore);
    s.driftScore = 0;
    s.driftSeconds = 0;
  }
  return jump;
}
