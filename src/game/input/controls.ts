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
const pulses = new Set<Action>();
export const controls = {
  set(source: string, action: Action, held: boolean) {
    const values = sources.get(source) ?? new Set<Action>();
    if (
      held &&
      !values.has(action) &&
      (action === "action" || action === "jump")
    )
      pulses.add(action);
    if (held) values.add(action);
    else values.delete(action);
    if (values.size) sources.set(source, values);
    else sources.delete(source);
  },
  clear() {
    sources.clear();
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
    return {
      steer: Number(held("right")) - Number(held("left")),
      throttle: Number(held("accelerate")),
      brake: Number(held("brake")),
      reverse: Number(held("reverse")),
      handbrake: Number(held("handbrake")),
      boost: held("boost"),
      jump: held("jump") || pulses.has("jump"),
      pitch: Number(held("pitchUp")) - Number(held("pitchDown")),
      roll: Number(held("rollRight")) - Number(held("rollLeft")),
      transform: held("action") || pulses.has("action"),
      ascend: Number(held("ascend")),
      descend: Number(held("descend")),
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
