export type Action =
  | "left"
  | "right"
  | "accelerate"
  | "brake"
  | "reverse"
  | "action"
  | "handbrake"
  | "boost"
  | "jump"
  | "pitchUp"
  | "pitchDown"
  | "rollLeft"
  | "rollRight"
  | "ascend"
  | "descend";
export interface ControlFrame {
  steer: number;
  throttle: number;
  brake: number;
  reverse: number;
  handbrake: number;
  boost: boolean;
  jump: boolean;
  pitch: number;
  roll: number;
  transform: boolean;
  ascend: number;
  descend: number;
}
const sources = new Map<string, Set<Action>>();
const analogSources = new Map<string, Partial<ControlFrame>>();
const pulses = new Map<string, Set<Action>>();
export const controls = {
  analog(source: string, frame: Partial<ControlFrame>) {
    analogSources.set(source, frame);
  },
  release(source: string, discardPulses = false) {
    if (discardPulses) pulses.delete(source);
    sources.delete(source);
    analogSources.delete(source);
  },
  set(source: string, action: Action, held: boolean) {
    const values = sources.get(source) ?? new Set<Action>();
    if (
      held &&
      !values.has(action) &&
      (action === "action" || action === "jump")
    ) {
      const queued = pulses.get(source) || new Set<Action>();
      queued.add(action);
      pulses.set(source, queued);
    }
    if (held) values.add(action);
    else values.delete(action);
    if (values.size) sources.set(source, values);
    else sources.delete(source);
  },
  clear() {
    sources.clear();
    analogSources.clear();
    pulses.clear();
  },
  sample(): ControlFrame {
    const frame = this.read();
    pulses.clear();
    return frame;
  },
  read(): ControlFrame {
    const held = (a: Action) => {
      for (const s of sources.values()) if (s.has(a)) return true;
      return false;
    };
    const analog = (key: keyof ControlFrame) => {
      let result = 0;
      for (const f of analogSources.values())
        result =
          Math.abs(Number(f[key] ?? 0)) > Math.abs(result)
            ? Number(f[key])
            : result;
      return Math.max(-1, Math.min(1, Number.isFinite(result) ? result : 0));
    };
    const pulsed = (a: Action) => [...pulses.values()].some((s) => s.has(a));
    return {
      steer:
        held("right") || held("left")
          ? Number(held("right")) - Number(held("left"))
          : analog("steer"),
      throttle: Math.max(Number(held("accelerate")), analog("throttle")),
      brake: Math.max(Number(held("brake")), analog("brake")),
      reverse: Number(held("reverse")),
      handbrake: Number(held("handbrake")),
      boost: held("boost"),
      jump: held("jump") || pulsed("jump"),
      pitch: Number(held("pitchUp")) - Number(held("pitchDown")),
      roll: Number(held("rollRight")) - Number(held("rollLeft")),
      transform: held("action") || pulsed("action"),
      ascend: Math.max(Number(held("ascend")), analog("ascend")),
      descend: Math.max(Number(held("descend")), analog("descend")),
    };
  },
};
export const keys: Record<string, Action> = {
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  KeyW: "accelerate",
  ArrowUp: "accelerate",
  KeyS: "reverse",
  ArrowDown: "reverse",
  Space: "brake",
  ShiftLeft: "handbrake",
  ShiftRight: "handbrake",
  KeyN: "boost",
  KeyJ: "jump",
  KeyI: "pitchDown",
  KeyK: "pitchUp",
  KeyQ: "rollLeft",
  KeyE: "rollRight",
  KeyF: "action",
  KeyU: "ascend",
  KeyO: "descend",
};
