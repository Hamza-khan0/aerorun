import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CanvasTexture,
  EquirectangularReflectionMapping,
  PMREMGenerator,
  SRGBColorSpace,
  DirectionalLight,
  Object3D,
} from "three";
import { vehiclePose as p } from "../vehicle/state";
import { useVisualQuality } from "./qualityContext";
import { qualityPresets } from "../config";
export function LandscapeLighting() {
  const { gl, scene } = useThree(),
    { quality, scale } = useVisualQuality(),
    sun = useRef<DirectionalLight>(null),
    target = useMemo(() => new Object3D(), []);
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!,
      g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#5981a3");
    g.addColorStop(0.42, "#c5d4dc");
    g.addColorStop(0.5, "#eee1c3");
    g.addColorStop(0.53, "#77796d");
    g.addColorStop(1, "#353c32");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const glow = ctx.createRadialGradient(350, 92, 1, 350, 92, 45);
    glow.addColorStop(0, "#fffdf3");
    glow.addColorStop(0.2, "#e9d6b7");
    glow.addColorStop(1, "rgba(223,213,195,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(280, 20, 140, 140);
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.mapping = EquirectangularReflectionMapping;
    const gen = new PMREMGenerator(gl),
      env = gen.fromEquirectangular(tex),
      previous = scene.environment;
    // R3F exposes the mutable Three.js scene for renderer-owned resources.
    // oxlint-disable-next-line react/immutability
    scene.environment = env.texture;
    scene.environmentIntensity = 0.65;
    tex.dispose();
    gen.dispose();
    return () => {
      scene.environment = previous;
      env.dispose();
    };
  }, [gl, scene]);
  useFrame(() => {
    if (!sun.current) return;
    const x = Math.round(p.x / 2) * 2,
      z = Math.round(p.z / 2) * 2,
      y = Math.max(0, p.y - 1);
    sun.current.target.position.set(x, y, z);
    sun.current.target.updateMatrixWorld();
    sun.current.position.set(x - 35, y + 48, z + 25);
  });
  const preset = qualityPresets[quality];
  return (
    <>
      <hemisphereLight args={["#bfd1df", "#70694e", 0.85]} />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        target={target}
        color="#fff0d7"
        intensity={2.7}
        castShadow={preset.shadows && scale > 0.75}
        shadow-mapSize={[preset.shadowSize, preset.shadowSize]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={130}
        shadow-bias={-0.0002}
        shadow-normalBias={0.025}
      />
    </>
  );
}
