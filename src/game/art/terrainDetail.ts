import { heightAt } from "../openworld/data";
/** Adaptive visual tessellation; coarse collision support remains unchanged. */
export function buildTerrainDetail(cx: number, cz: number, level: number) {
  const positions: number[] = [],
    normals: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const step = 12.5,
    n = 128,
    subdivision = level === 2 ? 4 : 2,
    radius = level === 2 ? 180 : level === 1 ? 130 : 60;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = -800 + i * step,
        z = -800 + j * step,
        sub =
          Math.hypot(x + step / 2 - cx, z + step / 2 - cz) < radius
            ? subdivision
            : 1;
      const heights = [
          heightAt(x, z),
          heightAt(x + step, z),
          heightAt(x, z + step),
          heightAt(x + step, z + step),
        ],
        base = positions.length / 3;
      for (let v = 0; v <= sub; v++)
        for (let u = 0; u <= sub; u++) {
          const fx = u / sub,
            fz = v / sub,
            xx = x + fx * step,
            zz = z + fz * step;
          // Same two support triangles as the coarse physics grid; subtle detail vanishes on every border.
          const h =
            fx + fz <= 1
              ? heights[0] +
                (heights[1] - heights[0]) * fx +
                (heights[2] - heights[0]) * fz
              : heights[3] +
                (heights[2] - heights[3]) * (1 - fx) +
                (heights[1] - heights[3]) * (1 - fz);
          const micro =
            sub > 1
              ? 0.035 *
                Math.sin(Math.PI * fx) ** 2 *
                Math.sin(Math.PI * fz) ** 2 *
                Math.sin(xx * 1.7 + zz * 0.9)
              : 0;
          positions.push(xx, h + micro, zz);
          uv.push(xx / 18, zz / 18);
          const sx = (heightAt(xx + 1, zz) - heightAt(xx - 1, zz)) / 2,
            sz = (heightAt(xx, zz + 1) - heightAt(xx, zz - 1)) / 2,
            len = Math.hypot(sx, 1, sz);
          normals.push(-sx / len, 1 / len, -sz / len);
          const slope = Math.hypot(sx, sz),
            blend = Math.min(1, slope * 2.5 + h / 160),
            shade = 0.92 + 0.08 * Math.sin(xx / 40) * Math.cos(zz / 45);
          // Linear-space equivalents of the natural grass/stone palette.
          colors.push(
            (0.184 * (1 - blend) + 0.296 * blend) * shade,
            (0.209 * (1 - blend) + 0.266 * blend) * shade,
            (0.095 * (1 - blend) + 0.205 * blend) * shade,
          );
        }
      for (let v = 0; v < sub; v++)
        for (let u = 0; u < sub; u++) {
          const a = base + v * (sub + 1) + u;
          indices.push(a, a + sub + 1, a + 1, a + 1, a + sub + 1, a + sub + 2);
        }
    }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uv: new Float32Array(uv),
    colors: new Float32Array(colors),
    indices: new Uint32Array(indices),
  };
}
