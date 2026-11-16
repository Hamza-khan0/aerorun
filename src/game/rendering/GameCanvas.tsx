import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { ChaseCamera } from "../camera/ChaseCamera";
import { Vehicle } from "../vehicle/Vehicle";
import { AerialWorld } from "../flight/AerialWorld";
import { DrivingEffects } from "./DrivingEffects";
import { OpenWorld } from "../openworld/OpenWorld";
import { TestWorld } from "../world/TestWorld";
import { physicsConfig, qualityPresets, type Quality } from "../config";
import { VisualQualityContext } from "../art/qualityContext";
import { DaySky } from "../art/DaySky";
import { VehicleShadow } from "../art/VehicleShadow";
import { renderStats } from "../art/renderStats";
import { art } from "../art/palette";
import { createAdaptiveState, observeQuality } from "../art/adaptive";
import { useDrivingSettings } from "../settings/settings";
export interface Metrics {
  fps: number;
  ms: number;
  memory?: number;
  draws?: number;
  triangles?: number;
  geometries?: number;
  textures?: number;
  scale?: number;
}
function Monitor({
  onMetrics,
  onScale,
  enabled,
  active,
  scale,
}: {
  onMetrics: (m: Metrics) => void;
  onScale: (s: number) => void;
  enabled: boolean;
  active: boolean;
  scale: number;
}) {
  const sample = useRef({ elapsed: 0, frames: 0, warmup: 0 }),
    adaptive = useRef(createAdaptiveState());
  const { gl, scene } = useThree();
  useFrame((_, delta) => {
    const s = sample.current;
    s.elapsed += delta;
    s.frames++;
    s.warmup += delta;
    if (s.elapsed >= 1) {
      const memory = (
          performance as Performance & { memory?: { usedJSHeapSize: number } }
        ).memory,
        ms = (s.elapsed * 1000) / s.frames;
      Object.assign(renderStats, {
        fps: Math.round(s.frames / s.elapsed),
        ms: Math.round(ms),
        draws: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        scale,
        vehicleReady: false,
      });
      scene.traverse((node) => {
        if (node.userData.vehicleArt)
          Object.assign(renderStats, {
            vehicleReady: true,
            ...node.userData.vehicleArt,
          });
      });
      onMetrics({
        fps: Math.round(s.frames / s.elapsed),
        ms: Math.round(ms),
        memory: memory
          ? Math.round(memory.usedJSHeapSize / 1048576)
          : undefined,
        draws: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        scale,
      });
      if (active && !document.hidden && s.warmup > 3)
        onScale(
          observeQuality(adaptive.current, ms, Math.min(2, s.elapsed), enabled),
        );
      else if (!enabled)
        onScale(observeQuality(adaptive.current, ms, 1, false));
      s.elapsed = 0;
      s.frames = 0;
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
  const preset = qualityPresets[quality],
    preferences = useDrivingSettings(),
    [scale, setScale] = useState(1);
  const visual = useMemo(
    () => ({ quality, scale, adaptive: preferences.adaptive }),
    [quality, scale, preferences.adaptive],
  );
  return (
    <VisualQualityContext.Provider value={visual}>
      <Canvas
        shadows={preset.shadows && scale > 0.75}
        dpr={[0.65, preset.dpr * scale]}
        camera={{ position: [12, 9, 19], fov: 55, near: 0.1, far: 1800 }}
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          toneMappingExposure: 0.95,
        }}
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
        <color attach="background" args={[art.sky]} />
        <fog attach="fog" args={[art.haze, 140, preset.view * 3]} />
        <hemisphereLight args={["#d3effa", "#6fa88c", 1.3]} />
        <ambientLight intensity={0.25} />
        <directionalLight
          color="#fff0ce"
          position={[-30, 45, 20]}
          intensity={2}
          castShadow={preset.shadows && scale > 0.75}
          shadow-mapSize={[preset.shadowSize, preset.shadowSize]}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={22}
          shadow-camera-bottom={-22}
          shadow-bias={-0.001}
          shadow-normalBias={0.04}
        />
        <DaySky />
        <Suspense fallback={null}>
          <Physics
            gravity={physicsConfig.gravity}
            timeStep={physicsConfig.step}
            paused={!active}
            interpolate
          >
            <OpenWorld />
            <TestWorld />
            <AerialWorld />
            <DrivingEffects />
            <VehicleShadow />
            <ChaseCamera />
            <Vehicle active={active} />
            <Ready onReady={onReady} />
          </Physics>
        </Suspense>
        <Monitor
          onMetrics={onMetrics}
          onScale={setScale}
          enabled={preferences.adaptive}
          active={active}
          scale={scale}
        />
      </Canvas>
    </VisualQualityContext.Provider>
  );
}
