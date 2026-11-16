import { useMemo, useEffect } from "react";
import { DataTexture, NearestFilter, RGBAFormat, SRGBColorSpace } from "three";
export function RaceGate() {
  const texture = useMemo(() => {
    const pixels = new Uint8Array(8 * 2 * 4);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 8; x++) {
        const cream = (x + y) % 2 === 0,
          color = cream ? [255, 240, 190] : [30, 69, 87],
          i = (y * 8 + x) * 4;
        pixels.set([...color, 255], i);
      }
    const t = new DataTexture(pixels, 8, 2, RGBAFormat);
    t.magFilter = NearestFilter;
    t.colorSpace = SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={[0, 0, 1]}>
      {[-6.4, 6.4].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 2.8, 0]}>
            <boxGeometry args={[0.4, 5.6, 0.5]} />
            <meshStandardMaterial color="#ff704f" />
          </mesh>
          <mesh position={[0, 5.65, 0]}>
            <boxGeometry args={[0.75, 0.3, 0.8]} />
            <meshStandardMaterial color="#fff0be" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 5.8, 0]}>
        <boxGeometry args={[13.2, 0.85, 0.35]} />
        <meshStandardMaterial map={texture} color="white" roughness={1} />
      </mesh>
    </group>
  );
}
