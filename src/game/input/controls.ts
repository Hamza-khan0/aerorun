export type Action =
  "left" | "right" | "accelerate" | "brake" | "reverse" | "action";
export interface ControlFrame {
  steer: number;
  throttle: number;
  brake: number;
  reverse: number;
  boost: boolean;
  pitch: number;
  roll: number;
  transform: boolean;
}
const sources = new Map<string, Set<Action>>();
export const controls = {
  set(source: string, action: Action, held: boolean) {
    const values = sources.get(source) ?? new Set<Action>();
    if (held) values.add(action);
    else values.delete(action);
    sources.set(source, values);
  },
  clear() {
    sources.clear();
  },
  read(): ControlFrame {
    const held = (a: Action) => [...sources.values()].some((s) => s.has(a));
    return {
      steer: Number(held("right")) - Number(held("left")),
      throttle: Number(held("accelerate")),
      brake: Number(held("brake")),
      reverse: Number(held("reverse")),
      boost: false,
      pitch: 0,
      roll: 0,
      transform: held("action"),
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
};
