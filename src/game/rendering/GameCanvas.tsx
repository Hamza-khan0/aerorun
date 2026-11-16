import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Sky } from "@react-three/drei";
import { ChaseCamera } from "../camera/ChaseCamera";
import { Vehicle } from "../vehicle/Vehicle";
import { AerialWorld } from "../flight/AerialWorld";
import { DrivingEffects } from "./DrivingEffects";
import { TestWorld } from "../world/TestWorld";
import { physicsConfig, qualityPresets, type Quality } from "../config";
export interface Metrics {
  fps: number;
  ms: number;
  memory?: number;
}
function Monitor({ onMetrics }: { onMetrics: (m: Metrics) => void }) {
  const sample = useRef({ elapsed: 0, frames: 0 });
  useFrame((_, delta) => {
    sample.current.elapsed += delta;
    sample.current.frames++;
    if (sample.current.elapsed >= 1) {
      const { elapsed, frames } = sample.current;
      const memory = (
        performance as Performance & { memory?: { usedJSHeapSize: number } }
      ).memory;
      onMetrics({
        fps: Math.round(frames / elapsed),
        ms: Math.round((elapsed * 1000) / frames),
        memory: memory
          ? Math.round(memory.usedJSHeapSize / 1048576)
          : undefined,
      });
      sample.current = { elapsed: 0, frames: 0 };
    }
  });
  return null;
}
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}
export function GameCanvas({
  active,
  quality,
  onReady,
  onMetrics,
  onError,
}: {
  active: boolean;
  quality: Quality;
  onReady: () => void;
  onMetrics: (m: Metrics) => void;
  onError: () => void;
}) {
  const preset = qualityPresets[quality];
  return (
    <Canvas
      shadows={preset.shadows}
      dpr={[1, preset.dpr]}
      camera={{ position: [12, 9, 19], fov: 55, near: 0.1, far: 240 }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener("webglcontextlost", onError, {
          once: true,
        })
      }
      fallback={
        <div className="panel">
          WebGL is unavailable. Try a supported browser.
        </div>
      }
    >
      <color attach="background" args={["#b8d9d5"]} />
      <fog attach="fog" args={["#b8d9d5", 45, 155]} />
      <ambientLight intensity={1.4} />
      <directionalLight
        position={[20, 35, 15]}
        intensity={2.5}
        castShadow={preset.shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
      />
      <Suspense fallback={null}>
        <Sky sunPosition={[30, 15, -30]} turbidity={8} rayleigh={0.6} />
        <Physics
          gravity={physicsConfig.gravity}
          timeStep={physicsConfig.step}
          paused={!active}
          interpolate
        >
          <TestWorld />
          <AerialWorld />
          <DrivingEffects />
          <ChaseCamera />
          <Vehicle active={active} />
          <Ready onReady={onReady} />
        </Physics>
      </Suspense>

      <Monitor onMetrics={onMetrics} />
    </Canvas>
  );
}
