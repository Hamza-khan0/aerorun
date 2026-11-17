import asphaltUrl from "../../assets/materials/asphalt_02.webp?url";
import groundUrl from "../../assets/materials/grass_ground.webp?url";
import stoneUrl from "../../assets/materials/rock_face.webp?url";
import treeUrl from "../../assets/materials/fir-tree.webp?url";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Texture } from "three";

/** Original seeded materials; no remote assets, licensing service or paid dependency. */
function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}
function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
function texture(kind: "asphalt" | "ground" | "stone" | "facade" | "foliage") {
  const size = kind === "facade" ? 512 : 256,
    c = canvas(size),
    ctx = c.getContext("2d")!,
    r = rng(412 + kind.length),
    pixels = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const grain = (r() - 0.5) * 25,
        broad =
          Math.sin(x * 0.09 + Math.sin(y * 0.05)) * Math.cos(y * 0.07) * 12,
        fine = Math.sin(y * 0.5 + x * 0.1) * 3;
      const base =
        kind === "asphalt"
          ? [66, 69, 70]
          : kind === "ground"
            ? [158, 160, 134]
            : kind === "stone"
              ? [139, 135, 124]
              : kind === "foliage"
                ? [122, 140, 113]
                : [192, 187, 176];
      for (let k = 0; k < 3; k++)
        pixels.data[(y * size + x) * 4 + k] =
          base[k] + grain + broad * (kind === "asphalt" ? 0.15 : 1) + fine;
      pixels.data[(y * size + x) * 4 + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  if (kind === "facade") {
    // Four-storey repeat: recessed glazing, frames, sills and roof utility area in top quarter.
    ctx.fillStyle = "#626765";
    ctx.fillRect(0, 0, size, 128);
    for (let y = 142; y < 500; y += 90)
      for (let x = 18; x < 500; x += 64) {
        ctx.fillStyle = "#7e827e";
        ctx.fillRect(x - 3, y - 3, 42, 62);
        const grad = ctx.createLinearGradient(0, y, 0, y + 55);
        grad.addColorStop(0, "#708e9a");
        grad.addColorStop(0.5, "#39484c");
        grad.addColorStop(1, r() > 0.8 ? "#baa98c" : "#243135");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, 36, 54);
        ctx.fillStyle = "#969c98";
        ctx.fillRect(x + 17, y, 2, 54);
        ctx.fillRect(x, y + 26, 36, 2);
        ctx.fillStyle = "#d2d0c7";
        ctx.fillRect(x - 3, y + 55, 42, 3);
      }
    for (let y = 130; y < 512; y += 90) {
      ctx.fillStyle = "#a7a69d";
      ctx.fillRect(0, y, 512, 4);
    }
  }
  if (kind === "asphalt") {
    ctx.strokeStyle = "rgba(24,25,25,.22)";
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      let x = r() * size,
        y = r() * size;
      ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        x += (r() - 0.5) * 20;
        y += r() * 16;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  if (kind === "foliage") {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#536344";
    for (let i = 0; i < 7; i++) {
      const y = 20 + i * 27,
        w = 15 + i * 12;
      ctx.beginPath();
      ctx.moveTo(size / 2, y);
      ctx.lineTo(size / 2 - w, y + 55);
      ctx.lineTo(size / 2 + w, y + 55);
      ctx.fill();
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 2;
  t.name = "procedural-" + kind;
  return t;
}
function contact() {
  const c = canvas(64),
    ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, "rgba(12,18,15,.5)");
  g.addColorStop(0.5, "rgba(12,18,15,.25)");
  g.addColorStop(1, "rgba(12,18,15,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
type Materials = {
  asphalt: Texture;
  ground: Texture;
  stone: Texture;
  facade: Texture;
  foliage: Texture;
  contact: Texture;
};
const MaterialContext = createContext<Materials | null>(null);
export function SurfaceLibrary({ children }: { children: ReactNode }) {
  const maps = useMemo(
    () => ({
      asphalt: texture("asphalt"),
      ground: texture("ground"),
      stone: texture("stone"),
      facade: texture("facade"),
      foliage: texture("foliage"),
      contact: contact(),
    }),
    [],
  );
  useEffect(() => {
    let alive = true;
    const images: HTMLImageElement[] = [];
    for (const [key, url] of Object.entries({
      asphalt: asphaltUrl,
      ground: groundUrl,
      stone: stoneUrl,
      foliage: treeUrl,
    })) {
      const image = new Image();
      images.push(image);
      image.onload = () => {
        if (alive) {
          const target = maps[key as keyof Materials];
          target.image.width = image.width;
          target.image.height = image.height;
          target.image.getContext("2d")!.drawImage(image, 0, 0);
          target.needsUpdate = true;
        }
      };
      image.src = url;
    }
    return () => {
      alive = false;
      images.forEach((i) => (i.onload = null));
      Object.values(maps).forEach((t) => t.dispose());
    };
  }, [maps]);
  return (
    <MaterialContext.Provider value={maps}>{children}</MaterialContext.Provider>
  );
}
// Shared typed hook belongs beside its provider.
// oxlint-disable-next-line react/only-export-components
export function useSurfaces() {
  const maps = useContext(MaterialContext);
  if (!maps) throw Error("Surface library missing");
  return maps;
}
