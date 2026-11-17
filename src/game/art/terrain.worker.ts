import { buildTerrainDetail } from "./terrainDetail";
self.onmessage = (e) => {
  const data = buildTerrainDetail(e.data.x, e.data.z, e.data.level);
  self.postMessage(
    { key: e.data.key, data },
    { transfer: Object.values(data).map((a) => a.buffer) },
  );
};
