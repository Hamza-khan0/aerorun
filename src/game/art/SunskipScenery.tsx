import { useSurfaces } from "./SurfaceLibrary";
import { pineGeometry, rockGeometry } from "./naturalGeometry";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  BufferGeometry,
  Color,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  MeshBasicMaterial,
  Object3D,
  Group,
} from "three";
import propsUrl from "../../assets/environments/valley-props.glb?url";
import { useVisualQuality } from "./qualityContext";
import { qualityPresets } from "../config";
import { art } from "./palette";
import { VisualAssetBoundary } from "./AssetBoundary";
import { trackSample } from "../world/track";
type Item = {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  r?: number;
};
function Batch({
  geometry,
  items,
  shadow = false,
  unlit = false,
  distanceMode,
}: {
  geometry: BufferGeometry;
  items: Item[];
  shadow?: boolean;
  unlit?: boolean;
  distanceMode?: "near" | "far";
}) {
  const { quality } = useVisualQuality();
  const maps = useSurfaces();
  const timer = useRef(1),
    live = useRef<InstancedMesh | null>(null),
    dummy = useRef(new Object3D()),
    tint = useRef(new Color());
  const asset = useMemo(() => {
    const material = unlit
        ? new MeshBasicMaterial({
            color: "white",
            vertexColors: true,
            fog: false,
            toneMapped: false,
          })
        : new MeshStandardMaterial({
            color: "white",
            map:
              geometry.getAttribute("uv") &&
              geometry.attributes.position.count === 18
                ? maps.foliage
                : null,
            alphaTest: geometry.attributes.position.count === 18 ? 0.35 : 0,
            side: geometry.attributes.position.count === 18 ? 2 : 0,
            roughness: 1,
            vertexColors: true,
          }),
      mesh = new InstancedMesh(geometry, material, items.length),
      dummy = new Object3D();
    items.forEach((item, i) => {
      dummy.position.set(...item.p);
      dummy.scale.set(...item.s);
      dummy.rotation.set(0, item.r ?? 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new Color(item.c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    return { mesh, material };
  }, [geometry, items, unlit, maps.foliage]);
  useEffect(
    () => () => {
      asset.mesh.dispose();
      asset.material.dispose();
    },
    [asset],
  );
  useEffect(() => {
    live.current = asset.mesh;
    timer.current = 1;
  }, [asset]);
  useFrame(({ camera }, delta) => {
    timer.current += delta;
    if (timer.current < 0.75 || !live.current) return;
    timer.current = 0;
    const mesh = live.current,
      d = dummy.current;
    let visible = 0;
    for (const item of items) {
      const distance = Math.hypot(
        camera.position.x - item.p[0],
        camera.position.y - item.p[1],
        camera.position.z - item.p[2],
      );
      if (
        distance > (unlit ? 270 : qualityPresets[quality].view + 20) ||
        (distanceMode === "near" && distance > 55) ||
        (distanceMode === "far" && distance <= 55)
      )
        continue;
      d.position.set(...item.p);
      d.scale.set(...item.s);
      d.rotation.set(0, item.r ?? 0, 0);
      d.updateMatrix();
      mesh.setMatrixAt(visible, d.matrix);
      mesh.setColorAt(
        visible,
        tint.current
          .set(item.c)
          .lerp(
            new Color("#ffffff"),
            geometry.getAttribute("color") ? 0.55 : 0,
          ),
      );
      visible++;
    }
    mesh.count = visible;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <primitive
      object={asset.mesh}
      castShadow={shadow}
      receiveShadow
      dispose={null}
    />
  );
}
function SceneryAssets() {
  const { nodes } = useGLTF(propsUrl),
    { quality, scale } = useVisualQuality();
  const count = Math.round(
    qualityPresets[quality].props * (scale < 0.8 ? 0.75 : 1),
  );
  const cube = (nodes.Cube as Mesh).geometry,
    canopy = useMemo(() => pineGeometry(), []),
    rock = useMemo(() => rockGeometry(), []),
    trunk = (nodes.Trunk as Mesh).geometry;
  useEffect(
    () => () => {
      canopy.dispose();
      rock.dispose();
    },
    [canopy, rock],
  );
  const data = useMemo(() => {
    const trees: Item[] = [],
      crowns: Item[] = [],
      rocks: Item[] = [],
      bushes: Item[] = [],
      hills: Item[] = [],
      posts: Item[] = [],
      boards: Item[] = [],
      lights: Item[] = [],
      clouds: Item[] = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1,
        x = side > 0 ? 76 + ((i * 7) % 19) : -12 - ((i * 13) % 42),
        z = -87 + ((i * 17) % 175),
        h = 2.8 + (i % 4) * 0.4;
      trees.push({
        p: [x, h * 0.35, z],
        s: [0.25, h * 0.7, 0.25],
        c: "#8a8064",
      });
      crowns.push({
        p: [x, h, z],
        s: [4.5, h * 2, 4.5],
        c: i % 3 ? "#637559" : "#8c9470",
        r: i * 0.6,
      });
      crowns.push({
        p: [x + 0.9, h * 0.85, z + 0.4],
        s: [3.5, h * 1.6, 3.5],
        c: "#7a8666",
        r: i * 0.4,
      });
      if (i % 2 === 0) {
        rocks.push({
          p: [x + 3, 0.45, z + 3],
          s: [1.3, 0.8, 0.9],
          c: i % 4 ? "#a09b8a" : "#aaa48e",
          r: i,
        });
        bushes.push({
          p: [x - 2, 0.5, z + 2],
          s: [1.3, 0.8, 1.2],
          c: "#747f57",
        });
      }
    }
    for (let i = 0; i < 10; i++) {
      const x = 15 + (i % 2) * 28,
        z = -37 + Math.floor(i / 2) * 7;
      trees.push({ p: [x, 1.1, z], s: [0.22, 2.2, 0.22], c: "#8a8064" });
      crowns.push({
        p: [x, 3.1, z],
        s: [5, 6, 5],
        c: i % 2 ? "#6d785c" : "#67795e",
      });
    }
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1;
      hills.push({
        p: [side * (114 + (i % 3) * 12), -2, -110 + i * 20],
        s: [24 + (i % 3) * 8, 12 + (i % 4) * 5, 28],
        c: i % 3 ? "#70b4a0" : "#e6bd93",
        r: i * 0.8,
      });
    }
    for (let i = 0; i < 12; i++) {
      const p = trackSample(i * 8, 8.6);
      posts.push({ p: [p.x, 2.6, p.z], s: [0.16, 5.2, 0.16], c: "#386073" });
      lights.push({
        p: [p.x, 5.15, p.z],
        s: [1, 0.2, 0.65],
        c: art.cream,
        r: p.yaw,
      });
      if (i % 3 === 0) {
        const q = trackSample(i * 8, -8.5);
        posts.push({ p: [q.x, 1.4, q.z], s: [0.12, 2.8, 0.12], c: "#386073" });
        boards.push({
          p: [q.x, 2.6, q.z],
          s: [2, 0.85, 0.18],
          c: i % 2 ? art.paint : art.checkpoint,
          r: q.yaw,
        });
      }
    }
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 3; j++)
        clouds.push({
          p: [
            -150 + i * 23 + j * 2.8,
            45 + (i % 4) * 4 + j,
            -100 + ((i * 41) % 180),
          ],
          s: [6 - j, 2.1 + j * 0.2, 3.2],
          c: "#fff5df",
        });
    return {
      trees,
      crowns,
      rocks,
      bushes,
      hills,
      posts,
      boards,
      lights,
      clouds,
    };
  }, [count]);
  const cloudRoot = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (cloudRoot.current)
      cloudRoot.current.position.x = Math.sin(clock.elapsedTime * 0.015) * 3;
  });
  return (
    <group>
      <Batch geometry={trunk} items={data.trees} />
      <Batch
        geometry={canopy}
        items={data.crowns}
        distanceMode="near"
        shadow={quality === "high"}
      />
      <Batch geometry={canopy} distanceMode="far" items={data.crowns} />
      <Batch geometry={rock} items={data.rocks} />
      <Batch geometry={canopy} items={data.bushes} />

      <Batch geometry={cube} items={data.posts} />
      <Batch geometry={cube} items={data.boards} />
      <Batch geometry={cube} items={data.lights} />
    </group>
  );
}
export function SunskipScenery() {
  return (
    <VisualAssetBoundary fallback={null}>
      <Suspense fallback={null}>
        <SceneryAssets />
      </Suspense>
    </VisualAssetBoundary>
  );
}
