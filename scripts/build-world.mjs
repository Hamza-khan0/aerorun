import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const js = stripTypeScriptTypes(
  readFileSync("src/game/openworld/data.ts", "utf8"),
);
const { chunkIds, generateChunk } = await import(
  "data:text/javascript;base64," + Buffer.from(js).toString("base64")
);
mkdirSync("src/assets/world", { recursive: true });
for (const c of chunkIds)
  writeFileSync(
    `src/assets/world/${c.id}.json`,
    JSON.stringify({ id: c.id, props: generateChunk(c.cx, c.cz) }),
  );
console.log("Built 64 deterministic world sectors");
