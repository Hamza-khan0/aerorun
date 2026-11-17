import fs from "node:fs/promises";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
// GLTFExporter uses the browser FileReader API for buffer packing, not for image generation.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((r) => {
      this.result = r;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((r) => {
      this.result =
        "data:application/octet-stream;base64," +
        Buffer.from(r).toString("base64");
      this.onloadend?.();
    });
  }
};
const output = new URL("../src/assets/vehicles/", import.meta.url);
await fs.mkdir(output, { recursive: true });
function material(name, color, extra = {}) {
  const m = new T.MeshStandardMaterial({
    color,
    roughness: 0.8,
    metalness: 0.05,
    ...extra,
  });
  m.name = name;
  return m;
}
function build(level = 0, concept = "kestrel", highDetail = false) {
  const root = new T.Group();
  root.name = concept;
  root.userData = {
    brand: "AERORUN",
    model: concept,
    units: "metres",
    forward: "-Z",
    author: "Original project geometry",
    lod: level,
  };
  const m = {
    paint: material("Paint", "#ff704f"),
    accent: material("Accent", "#fff1c2"),
    glass: material("Glass", "#173f59", { roughness: 0.25, metalness: 0.15 }),
    tire: material("Tire", "#23394b"),
    alloy: material("Alloy", "#e8f2dd", { metalness: 0.3 }),
    dark: material("Mechanism", "#285568"),
    lamp: material("Headlamp", "#fff8cc", {
      emissive: "#ffdb84",
      emissiveIntensity: 0.35,
    }),
    tail: material("TailLamp", "#ff4b67", {
      emissive: "#ff2847",
      emissiveIntensity: 0.3,
    }),
    glow: material("JetGlow", "#80f0e8", {
      emissive: "#31c9df",
      emissiveIntensity: 0.8,
    }),
  };
  const group = (name, parent = root, pos = [0, 0, 0]) => {
    const g = new T.Group();
    g.name = name;
    g.position.set(...pos);
    parent.add(g);
    return g;
  };
  const chassis = group("Chassis");
  function mesh(parent, geometry, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const o = new T.Mesh(geometry, mat);
    o.position.set(...pos);
    o.rotation.set(...rot);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  const box = (parent, size, mat, pos, round = 0.07) =>
    mesh(
      parent,
      level === 2
        ? new T.BoxGeometry(...size)
        : new RoundedBoxGeometry(
            ...size,
            highDetail ? 4 : level === 0 ? 2 : 1,
            round,
          ),
      mat,
      pos,
    );
  const profile = new T.Shape();
  profile.moveTo(-0.59, -1.64);
  profile.quadraticCurveTo(-0.88, -1.53, -0.88, -1.1);
  profile.lineTo(-0.83, 1.35);
  profile.quadraticCurveTo(-0.8, 1.65, 0, 1.65);
  profile.quadraticCurveTo(0.8, 1.65, 0.83, 1.35);
  profile.lineTo(0.88, -1.1);
  profile.quadraticCurveTo(0.88, -1.53, 0.59, -1.64);
  profile.closePath();
  const shell = new T.ExtrudeGeometry(profile, {
    depth: 0.36,
    bevelEnabled: level < 2,
    bevelSegments: highDetail ? 4 : level === 0 ? 2 : 1,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    curveSegments: highDetail ? 10 : level === 0 ? 5 : 2,
  });
  mesh(chassis, shell, m.paint, [0, -0.16, 0], [-Math.PI / 2, 0, 0]);
  box(chassis, [1.38, 0.14, 2.75], m.dark, [0, -0.25, 0.05], 0.05);
  const cabin = new T.BoxGeometry(1.32, 0.58, 1.65);
  const cp = cabin.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    if (cp.getY(i) > 0) {
      cp.setX(i, cp.getX(i) * 0.88);
      cp.setZ(i, cp.getZ(i) * 0.62 + 0.08);
    }
  }
  cabin.computeVertexNormals();
  mesh(chassis, cabin, m.glass, [0, 0.47, -0.05]);
  box(chassis, [1.36, 0.1, 1.03], m.paint, [0, 0.77, 0.08], 0.08);
  box(chassis, [0.25, 0.025, 1.05], m.accent, [0, 0.83, 0.07], 0.01);
  for (const x of [-0.21, 0.21])
    box(chassis, [0.12, 0.03, 0.85], m.accent, [x, 0.255, -1.02], 0.01);
  box(chassis, [1.55, 0.18, 0.25], m.dark, [0, -0.03, -1.61]);
  for (const x of [-0.56, 0.56]) {
    box(chassis, [0.42, 0.14, 0.13], m.lamp, [x, 0.11, -1.65], 0.04);
    box(chassis, [0.43, 0.12, 0.12], m.tail, [x, 0.13, 1.65], 0.03);
  }
  box(chassis, [1.75, 0.12, 0.32], m.accent, [0, 0.29, 1.36], 0.035);
  if (level < 2) {
    for (const x of [-0.87, 0.87]) {
      box(chassis, [0.12, 0.16, 0.6], m.dark, [x, 0.11, 0.45], 0.03);
      box(chassis, [0.06, 0.07, 0.48], m.glow, [x * 1.01, 0.13, 0.45], 0.02);
      box(chassis, [0.22, 0.13, 0.25], m.paint, [x, 0.48, -0.42], 0.04);
    }
    for (const z of [-0.5, -0.3, -0.1])
      box(chassis, [0.35, 0.03, 0.055], m.dark, [0.51, 0.27, z + 0.9], 0.01);
  }
  // Original arrow emblem, geometry rather than a texture or font download.
  const emblem = new T.Shape();
  emblem.moveTo(-0.12, 0);
  emblem.lineTo(0, 0.18);
  emblem.lineTo(0.12, 0);
  emblem.lineTo(0, 0.065);
  emblem.closePath();
  mesh(
    chassis,
    new T.ShapeGeometry(emblem),
    m.dark,
    [0, 0.28, -1.15],
    [-Math.PI / 2, 0, 0],
  );
  const mounts = [
    [-0.88, 0.05, -1.08],
    [0.88, 0.05, -1.08],
    [-0.88, 0.05, 1.08],
    [0.88, 0.05, 1.08],
  ];
  for (let i = 0; i < 4; i++) {
    const wheel = group(
      ["Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"][i],
      root,
      mounts[i],
    );
    const spin = group("Spin_" + ["FL", "FR", "RL", "RR"][i], wheel);
    const segments = highDetail ? 32 : level === 0 ? 16 : level === 1 ? 14 : 8;
    const tire = new T.LatheGeometry(
      [
        new T.Vector2(0.22, -0.14),
        new T.Vector2(0.31, -0.14),
        new T.Vector2(0.36, -0.09),
        new T.Vector2(0.36, 0.09),
        new T.Vector2(0.31, 0.14),
        new T.Vector2(0.22, 0.14),
      ],
      segments,
    );
    mesh(spin, tire, m.tire, [0, 0, 0], [0, 0, Math.PI / 2]);
    mesh(
      spin,
      new T.CylinderGeometry(0.23, 0.23, 0.29, segments),
      m.dark,
      [0, 0, 0],
      [0, 0, Math.PI / 2],
    );
    if (level < 2) {
      const side = Math.sign(mounts[i][0]);
      mesh(
        spin,
        new T.CylinderGeometry(0.11, 0.11, 0.025, 8),
        m.accent,
        [side * 0.157, 0, 0],
        [0, 0, Math.PI / 2],
      );
      for (let j = 0; j < 5; j++) {
        const spoke = box(
          spin,
          [0.025, 0.33, 0.055],
          m.alloy,
          [side * 0.15, 0, 0],
          0.01,
        );
        spoke.rotation.x = (j * Math.PI) / 5;
      }
    }
  }
  for (const side of [-1, 1]) {
    const id = side < 0 ? "L" : "R";
    const wing = group("Wing_" + id, root, [side * 0.65, 0.06, 0.2]);
    wing.rotation.y = side * 1.48;
    const panel = group("WingPanel", wing);
    const shape = new T.Shape();
    shape.moveTo(0, -0.55);
    shape.lineTo(side * 2.7, -0.1);
    shape.lineTo(side * 2.8, 0.5);
    shape.lineTo(side * 0.2, 0.65);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: false,
      steps: 1,
    });
    mesh(panel, g, m.accent, [0, 0.04, 0], [Math.PI / 2, 0, 0]);
    box(panel, [0.2, 0.09, 1], m.paint, [side * 2.63, 0.02, 0.18], 0.025);
    box(panel, [0.22, 0.17, 0.65], m.dark, [side * 0.15, 0, 0], 0.04);
    const flap = group("Flap_" + id, wing, [side * 1.4, 0, 0.61]);
    box(flap, [2.3, 0.07, 0.18], m.paint, [0, 0, 0], 0.02);
    const jet = group("Jet_" + id, root, [side * 0.58, -0.08, 1.55]);
    mesh(
      jet,
      new T.CylinderGeometry(0.25, 0.21, 0.6, level === 2 ? 8 : 12),
      m.dark,
      [0, 0, 0],
      [Math.PI / 2, 0, 0],
    );
    mesh(
      jet,
      new T.TorusGeometry(0.22, 0.045, 5, level === 2 ? 8 : 12),
      m.alloy,
      [0, 0, 0.3],
    );
    mesh(
      jet,
      new T.CylinderGeometry(0.17, 0.17, 0.02, 10),
      m.glow,
      [0, 0, 0.32],
      [Math.PI / 2, 0, 0],
    );
  }
  // Material-bucket merging keeps the exporter hierarchy while reducing draw calls.
  root.traverse((o) => {
    if (!o.isGroup) return;
    const buckets = new Map();
    for (const child of [...o.children])
      if (child.isMesh) {
        child.updateMatrix();
        let g = child.geometry.clone().applyMatrix4(child.matrix);
        if (g.index) g = g.toNonIndexed();
        g.deleteAttribute("uv");
        const list = buckets.get(child.material) ?? [];
        list.push(g);
        buckets.set(child.material, list);
        o.remove(child);
      }
    for (const [mat, list] of buckets) {
      const combined = mergeGeometries(list, false);
      const item = new T.Mesh(mergeVertices(combined, 1e-4), mat);
      item.name = o.name + "_" + mat.name;
      item.castShadow = true;
      item.receiveShadow = true;
      o.add(item);
    }
  });
  if (concept === "nomad") {
    chassis.scale.set(1.1, 1.12, 0.96);
    m.paint.color.set("#f7ba55");
    box(chassis, [1.4, 0.12, 1.1], m.dark, [0, 0.94, 0.1], 0.03);
  }
  if (concept === "vector") {
    chassis.scale.set(0.9, 0.72, 1.08);
    m.paint.color.set("#7688dd");
  }
  return root;
}
const manifest = [];
for (const [name, level, concept] of [
  ["kestrel-detail", 0, "kestrel"],
  ["kestrel-hero", 0, "kestrel"],
  ["kestrel-mid", 1, "kestrel"],
  ["kestrel-far", 2, "kestrel"],
  ["nomad-concept", 1, "nomad"],
  ["vector-concept", 1, "vector"],
]) {
  const root = build(level, concept, name === "kestrel-detail");
  root.updateMatrixWorld(true);
  const animations = [
    new T.AnimationClip(
      "DeployWings",
      1.1,
      [-1, 1].map(
        (side) =>
          new T.NumberKeyframeTrack(
            "Wing_" + (side < 0 ? "L" : "R") + ".rotation[y]",
            [0, 1.1],
            [side * 1.48, 0],
          ),
      ),
    ),
    new T.AnimationClip(
      "RetractWings",
      1,
      [-1, 1].map(
        (side) =>
          new T.NumberKeyframeTrack(
            "Wing_" + (side < 0 ? "L" : "R") + ".rotation[y]",
            [0, 1],
            [0, side * 1.48],
          ),
      ),
    ),
  ];
  // Export quaternion tracks: glTF rotations do not support Euler component tracks.
  const clips = animations.map(
    (clip) =>
      new T.AnimationClip(
        clip.name,
        clip.duration,
        [-1, 1].map((side) => {
          const a = new T.Quaternion().setFromAxisAngle(
              new T.Vector3(0, 1, 0),
              clip.name === "DeployWings" ? side * 1.48 : 0,
            ),
            b = new T.Quaternion().setFromAxisAngle(
              new T.Vector3(0, 1, 0),
              clip.name === "DeployWings" ? 0 : side * 1.48,
            );
          return new T.QuaternionKeyframeTrack(
            "Wing_" + (side < 0 ? "L" : "R") + ".quaternion",
            [0, clip.duration],
            [...a.toArray(), ...b.toArray()],
          );
        }),
      ),
  );
  const binary = await new GLTFExporter().parseAsync(root, {
    binary: true,
    animations: clips,
    onlyVisible: false,
  });
  await fs.writeFile(new URL(name + ".glb", output), Buffer.from(binary));
  let triangles = 0,
    draws = 0;
  root.traverse((o) => {
    if (o.isMesh) {
      triangles +=
        (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
      draws++;
    }
  });
  manifest.push({
    file: name + ".glb",
    bytes: binary.byteLength,
    triangles,
    draws,
    role: concept === "kestrel" ? "runtime LOD" : "future concept",
  });
}
await fs.writeFile(
  new URL("manifest.json", output),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(manifest);

// Shared, unit-scale prop library. Per-instance transforms/colors stay in the scene data.
const library = new T.Group();
library.name = "SunskipPropLibrary";
for (const [name, geometry] of [
  ["Canopy", new T.IcosahedronGeometry(1, 1)],
  ["Rock", new T.IcosahedronGeometry(1, 0)],
  ["Cube", new T.BoxGeometry(1, 1, 1)],
  ["Trunk", new T.CylinderGeometry(0.7, 1, 1, 6)],
  ["Hill", new T.SphereGeometry(1, 10, 6)],
]) {
  const position = geometry.attributes.position,
    colors = [];
  for (let i = 0; i < position.count; i++) {
    const shade =
      0.78 + Math.max(0, Math.min(1, (position.getY(i) + 1) / 2)) * 0.22;
    colors.push(shade, shade, shade);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mat = material("PropSurface", "#ffffff", { vertexColors: true });
  const mesh = new T.Mesh(geometry, mat);
  mesh.name = name;
  library.add(mesh);
}
const propBinary = await new GLTFExporter().parseAsync(library, {
  binary: true,
});
await fs.writeFile(
  new URL("../src/assets/environments/valley-props.glb", import.meta.url),
  Buffer.from(propBinary),
);
console.log("Prop library bytes:", propBinary.byteLength);
