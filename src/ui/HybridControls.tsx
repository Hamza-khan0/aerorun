import { useEffect, useState, useRef } from "react";
import { controls, type Action } from "../game/input/controls";
import { vehiclePose as p } from "../game/vehicle/state";
export function TouchControl({
  action,
  children,
}: {
  action: Action;
  children: React.ReactNode;
}) {
  const [held, setHeld] = useState<Action | null>(null);
  const pointers = useRef(new Set<number>());
  useEffect(() => {
    const activePointers = pointers.current;
    return () => {
      activePointers.forEach((id) =>
        controls.set(`touch-${id}`, action, false),
      );
      activePointers.clear();
    };
  }, [action]);
  return (
    <button
      aria-label={action}
      data-held={held === action}
      className={`touch ${action}`}
      onPointerDown={(e) => {
        setHeld(action);
        pointers.current.add(e.pointerId);
        e.currentTarget.setPointerCapture(e.pointerId);
        controls.set(`touch-${e.pointerId}`, action, true);
      }}
      onPointerUp={(e) => {
        setHeld(null);
        pointers.current.delete(e.pointerId);
        controls.set(`touch-${e.pointerId}`, action, false);
      }}
      onPointerCancel={(e) => {
        setHeld(null);
        pointers.current.delete(e.pointerId);
        controls.set(`touch-${e.pointerId}`, action, false);
      }}
      onLostPointerCapture={(e) => {
        setHeld(null);
        pointers.current.delete(e.pointerId);
        controls.set(`touch-${e.pointerId}`, action, false);
      }}
    >
      {children}
    </button>
  );
}
export function HybridControls() {
  const [phase, setPhase] = useState(p.flightPhase);
  useEffect(() => {
    const id = setInterval(() => setPhase(p.flightPhase), 100);
    return () => clearInterval(id);
  }, []);
  const flying =
    phase !== "driving" && phase !== "deploying" && phase !== "retracting";
  return (
    <>
      <div className="transform-control">
        <TouchControl action="action">
          {phase === "driving"
            ? "FLY ↗"
            : phase === "deploying"
              ? "DEPLOYING"
              : phase === "descending"
                ? "RESUME FLIGHT"
                : phase === "landing" || phase === "retracting"
                  ? "LANDING"
                  : "LAND ↓"}
        </TouchControl>
      </div>
      <div className="arcade-actions">
        {flying ? (
          <>
            <TouchControl action="ascend">CLIMB ↑</TouchControl>
            <TouchControl action="descend">DIVE ↓</TouchControl>
            <TouchControl action="boost">NITRO</TouchControl>
          </>
        ) : (
          <>
            <TouchControl action="handbrake">DRIFT</TouchControl>
            <TouchControl action="boost">NITRO</TouchControl>
            <TouchControl action="jump">JUMP ↑</TouchControl>
          </>
        )}
      </div>
      <div className="touches">
        <div>
          <TouchControl action="left">←</TouchControl>
          <TouchControl action="right">→</TouchControl>
        </div>
        <div>
          {flying ? (
            <>
              <TouchControl action="pitchUp">NOSE ↑</TouchControl>
              <TouchControl action="brake">AIRBRAKE</TouchControl>
              <TouchControl action="accelerate">THRUST</TouchControl>
            </>
          ) : (
            <>
              <TouchControl action="reverse">REV ↓</TouchControl>
              <TouchControl action="brake">BRAKE</TouchControl>
              <TouchControl action="accelerate">GO ↑</TouchControl>
            </>
          )}
        </div>
      </div>
    </>
  );
}
