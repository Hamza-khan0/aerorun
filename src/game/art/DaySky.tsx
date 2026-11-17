import { useEffect, useMemo } from "react";
import { BackSide, CanvasTexture, SRGBColorSpace } from "three";
function noise(x: number, y: number) {
  const hash = (a: number, b: number) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const ix = Math.floor(x),
    iy = Math.floor(y),
    fx = x - ix,
    fy = y - iy,
    u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy);
  return (
    (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v) +
    (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v
  );
}
function skyMap() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!,
    image = ctx.createImageData(1024, 512);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 1024; x++) {
      const altitude = Math.max(0, 1 - y / 256),
        horizon = [195, 201, 198],
        zenith = [70, 109, 143],
        t = Math.pow(altitude, 0.45);
      let cloud = 0,
        amp = 0.6;
      for (let i = 0; i < 4; i++) {
        cloud += noise((x / 80) * 2 ** i, (y / 23) * 2 ** i) * amp;
        amp *= 0.5;
      }
      const mask =
        Math.max(0, Math.min(1, (cloud - 0.55) * 3)) *
        Math.min(1, altitude * 8) *
        0.8;
      const idx = (y * 1024 + x) * 4;
      for (let k = 0; k < 3; k++) {
        const base = horizon[k] * (1 - t) + zenith[k] * t;
        image.data[idx + k] = base * (1 - mask) + (232 - k * 3) * mask;
      }
      image.data[idx + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  const g = ctx.createRadialGradient(700, 170, 2, 700, 170, 55);
  g.addColorStop(0, "rgba(255,247,219,1)");
  g.addColorStop(0.07, "rgba(255,243,211,.95)");
  g.addColorStop(0.16, "rgba(255,233,196,.3)");
  g.addColorStop(1, "rgba(255,233,196,0)");
  ctx.fillStyle = g;
  ctx.fillRect(640, 110, 120, 120);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}
export function DaySky() {
  const map = useMemo(() => skyMap(), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh renderOrder={-1}>
      <sphereGeometry args={[1600, 32, 16]} />
      <meshBasicMaterial
        map={map}
        side={BackSide}
        depthWrite={false}
        toneMapped={false}
        fog={false}
      />
    </mesh>
  );
}
