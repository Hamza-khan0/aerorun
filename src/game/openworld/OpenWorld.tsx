import { DetailedTerrain } from "../art/DetailedTerrain";
import { GroundContacts } from "../art/GroundContacts";
import { useSurfaces } from "../art/SurfaceLibrary";
import {
  pineGeometry,
  buildingGeometry,
  rockGeometry,
} from "../art/naturalGeometry";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  RigidBody,
  CuboidCollider,
  TrimeshCollider,
} from "@react-three/rapier";
import {
  BufferGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  Object3D,
  Color,
} from "three";
import {
  WORLD,
  heightAt,
  roads,
  chunkIds,
  wantedChunks,
  generateChunk,
  regionAt,
  surfaceAt,
  landmarks,
  checkpoints,
  airRoute,
  worldState as s,
  type Prop,
} from "./data";
import { vehiclePose as p } from "../vehicle/state";
import { useVisualQuality } from "../art/qualityContext";
const urls = import.meta.glob("../../assets/world/*.json", {
  query: "?url&no-inline",
  import: "default",
  eager: true,
}) as Record<string, string>;
function terrainGeometry() {
  const g = new BufferGeometry(),
    v: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  const n = 128;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = -800 + (i * 1600) / n,
        z = -800 + (j * 1600) / n;
      v.push(x, heightAt(x, z), z);
      const color = new Color("#777e57");
      const slope =
        Math.hypot(
          heightAt(x + 4, z) - heightAt(x - 4, z),
          heightAt(x, z + 4) - heightAt(x, z - 4),
        ) / 8;
      color.lerp(
        new Color("#948d7d"),
        Math.min(1, slope * 2.5 + heightAt(x, z) / 160),
      );
      color.multiplyScalar(0.92 + 0.08 * Math.sin(x / 40) * Math.cos(z / 45));
      colors.push(color.r, color.g, color.b);
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      indices.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
  g.setAttribute("position", new Float32BufferAttribute(v, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.setAttribute(
    "uv",
    new Float32BufferAttribute(
      v.flatMap((_, i) => (i % 3 === 0 ? [v[i] / 18, v[i + 2] / 18] : [])),
      2,
    ),
  );
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function roadGeometry(marking = false) {
  const v: number[] = [],
    idx: number[] = [];
  for (const r of roads) {
    const points = r.points,
      closed =
        points[0][0] === points.at(-1)![0] &&
        points[0][1] === points.at(-1)![1];
    const normal = (a: number[], b: number[]) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
    };
    const offset = (i: number) => {
      const current = points[i],
        before =
          i > 0 ? points[i - 1] : closed ? points[points.length - 2] : current,
        after =
          i < points.length - 1 ? points[i + 1] : closed ? points[1] : current;
      const n1 =
          before === current ? normal(current, after) : normal(before, current),
        n2 = after === current ? n1 : normal(current, after),
        mx = n1[0] + n2[0],
        mz = n1[1] + n2[1],
        length = Math.hypot(mx, mz) || 1,
        den = Math.max(0.5, (mx * n2[0] + mz * n2[1]) / length),
        width = marking ? 0.18 : r.width / 2;
      return [((mx / length) * width) / den, ((mz / length) * width) / den];
    };
    for (let k = 1; k < points.length; k++) {
      const [ax, az] = points[k - 1],
        [bx, bz] = points[k],
        n = Math.ceil(Math.hypot(bx - ax, bz - az) / 8),
        a = offset(k - 1),
        b = offset(k),
        base = v.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          x = ax + (bx - ax) * t,
          z = az + (bz - az) * t,
          nx = a[0] + (b[0] - a[0]) * t,
          nz = a[1] + (b[1] - a[1]) * t;
        for (const side of [-1, 1]) {
          const xx = x + nx * side,
            zz = z + nz * side;
          v.push(
            xx,
            heightAt(xx, zz) +
              (marking ? 0.15 : 0.12) +
              (Math.abs(z - 400) < 1 && Math.abs(x) < 120
                ? 4 * (1 + Math.cos((Math.PI * x) / 120))
                : 0),
            zz,
          );
        }
      }
      for (let i = 0; i < n; i++) {
        const a = base + i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(v, 3));
  g.setAttribute(
    "uv",
    new Float32BufferAttribute(
      v.flatMap((_, i) => (i % 3 === 0 ? [v[i] / 6, v[i + 2] / 6] : [])),
      2,
    ),
  );
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function Batch({
  props,
  kind,
  geometry,
}: {
  props: Prop[];
  kind: Prop["kind"];
  geometry: BufferGeometry;
}) {
  const maps = useSurfaces();
  const items = useMemo(
    () => props.filter((p) => p.kind === kind),
    [props, kind],
  );
  const ref = useRef<InstancedMesh>(null);
  useEffect(() => {
    if (!ref.current) return;
    const o = new Object3D();
    items.forEach((p, i) => {
      o.position.set(p.x, p.y + p.size / 2, p.z);
      o.scale.set(
        p.size * (kind === "building" ? 1 : 0.65),
        p.size,
        p.size * (kind === "building" ? 1 : 0.65),
      );
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      ref.current!.setColorAt(
        i,
        new Color(
          kind === "tree" ? "#c4cdb7" : kind === "rock" ? "#9a9385" : p.color,
        ).lerp(new Color("#9b9c94"), kind === "building" ? 0.75 : 0),
      );
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items, kind]);
  useEffect(() => {
    const mesh = ref.current;
    return () => {
      mesh?.dispose();
      const mat = mesh?.material;
      if (mat && !Array.isArray(mat)) mat.dispose();
    };
  }, []);
  return (
    <instancedMesh
      castShadow
      receiveShadow
      dispose={null}
      ref={ref}
      args={[geometry, undefined, items.length]}
    >
      <meshStandardMaterial
        map={
          kind === "building"
            ? maps.facade
            : kind === "rock"
              ? maps.stone
              : maps.foliage
        }
        alphaTest={kind === "tree" ? 0.35 : 0}
        side={kind === "tree" ? 2 : 0}
        vertexColors={kind === "tree"}
        roughness={kind === "building" ? 0.65 : 1}
      />
    </instancedMesh>
  );
}
function Sector({
  props,
  box,
  cone,
  physics,
  rock,
}: {
  props: Prop[];
  box: BufferGeometry;
  cone: BufferGeometry;
  physics: boolean;
  rock: BufferGeometry;
}) {
  return (
    <group>
      <GroundContacts items={props} />
      <Batch props={props} kind="building" geometry={box} />
      <Batch props={props} kind="rock" geometry={rock} />
      <Batch props={props} kind="tree" geometry={cone} />
      {physics && (
        <RigidBody type="fixed" colliders={false}>
          {props
            .filter((p) => p.kind === "building" || p.kind === "rock")
            .map((p, i) => (
              <CuboidCollider
                key={i}
                args={[
                  p.size * (p.kind === "building" ? 0.5 : 0.325),
                  p.size / 2,
                  p.size * (p.kind === "building" ? 0.5 : 0.325),
                ]}
                position={[p.x, p.y + p.size / 2, p.z]}
                collisionGroups={0x0002ffff}
              />
            ))}
        </RigidBody>
      )}
    </group>
  );
}
function Solid({
  at,
  size,
  color = "#e5b78e",
}: {
  at: [number, number, number];
  size: [number, number, number];
  color?: string;
}) {
  return (
    <RigidBody type="fixed" colliders="cuboid" position={at}>
      <mesh receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} />
      </mesh>
    </RigidBody>
  );
}
function Features() {
  return (
    <group>
      {landmarks.map((l) => {
        const y = heightAt(l.x, l.z);
        return (
          <group key={l.id}>
            {l.kind === "tower" && (
              <>
                <Solid
                  at={[l.x, y + 22, l.z]}
                  size={[10, 44, 10]}
                  color="#ef8d6b"
                />
                <Solid
                  at={[l.x, y + 44, l.z]}
                  size={[24, 4, 24]}
                  color="#fff0be"
                />
              </>
            )}
            {l.kind === "windmill" && (
              <>
                <Solid at={[l.x, y + 10, l.z]} size={[7, 20, 7]} />
                <mesh position={[l.x, y + 20, l.z + 4]} rotation={[0, 0, 0.6]}>
                  <boxGeometry args={[26, 2, 1]} />
                  <meshStandardMaterial color="#fff0be" />
                </mesh>
              </>
            )}
            {l.kind === "pad" && (
              <>
                <mesh
                  position={[l.x, y + 0.25, l.z]}
                  rotation={[-Math.PI / 2, 0, 0]}
                >
                  <circleGeometry args={[20, 24]} />
                  <meshStandardMaterial color="#fff0be" />
                </mesh>
                <mesh
                  position={[l.x, y + 0.3, l.z]}
                  rotation={[-Math.PI / 2, 0, 0]}
                >
                  <ringGeometry args={[16, 17, 24]} />
                  <meshBasicMaterial color="#249daa" />
                </mesh>
              </>
            )}
          </group>
        );
      })}
      {/* Elevated viaduct merges smoothly into the existing road through approach ramps. */}
      {[-45, 0, 45].map((x) => (
        <Solid
          key={x}
          at={[x, heightAt(0, 400) + 3, 400]}
          size={[4, 10, 4]}
          color="#eeab68"
        />
      ))}
      {/* Tunnel remains open along Z; no hidden solid mountain blocks the bore. */}
      {[-1, 1].map((side) => (
        <Solid
          key={side}
          at={[-400 + side * 12, heightAt(-400, -140) + 5, -140]}
          size={[4, 14, 100]}
          color="#cc8d79"
        />
      ))}
      <Solid
        at={[-400, heightAt(-400, -140) + 13, -140]}
        size={[28, 3, 100]}
        color="#e5b78e"
      />
      {[-180, -140, -100].map((z) => (
        <mesh key={z} position={[-400, heightAt(-400, -140) + 11, z]}>
          <boxGeometry args={[10, 0.2, 1]} />
          <meshBasicMaterial color="#fff0be" />
        </mesh>
      ))}
      <RigidBody
        type="fixed"
        colliders="cuboid"
        position={[190, heightAt(190, 0) + 1.5, 0]}
        rotation={[0, 0, -0.12]}
      >
        <mesh>
          <boxGeometry args={[24, 1, 12]} />
          <meshStandardMaterial color="#ef8d6b" />
        </mesh>
      </RigidBody>
    </group>
  );
}
export function OpenWorld() {
  const maps = useSurfaces();
  const { quality } = useVisualQuality(),
    [loaded, setLoaded] = useState<Record<string, Prop[]>>({}),
    [near, setNear] = useState<string[]>([]),
    timer = useRef(1),
    requests = useRef(new Map<string, AbortController>()),
    desired = useRef(new Set<string>()),
    last = useRef({ x: 0, z: 0 });
  const terrain = useMemo(() => terrainGeometry(), []),
    road = useMemo(() => roadGeometry(), []),
    markings = useMemo(() => roadGeometry(true), []),
    box = useMemo(() => buildingGeometry(), []),
    rock = useMemo(() => rockGeometry(), []),
    cone = useMemo(() => pineGeometry(), []);
  useEffect(
    () => () => {
      terrain.dispose();
      road.dispose();
      markings.dispose();
      box.dispose();
      rock.dispose();
      cone.dispose();
      requests.current.forEach((c) => c.abort());
    },
    [terrain, road, markings, box, cone, rock],
  );
  useFrame((_, dt) => {
    timer.current += dt;
    if (timer.current < 0.4) return;
    timer.current = 0;
    const wanted = wantedChunks(p.x, p.z, p.y, p.speed, p.yaw, quality),
      ids = new Set(wanted.map((c) => c.id));
    desired.current = ids;
    setNear(
      chunkIds
        .filter(
          (c) =>
            Math.hypot(c.cx * 200 + 100 - p.x, c.cz * 200 + 100 - p.z) < 310,
        )
        .map((c) => c.id),
    );
    setLoaded((old) =>
      Object.fromEntries(Object.entries(old).filter(([id]) => ids.has(id))),
    );
    for (const [id, controller] of requests.current)
      if (!ids.has(id)) {
        controller.abort();
        requests.current.delete(id);
      }
    let budget = 2;
    for (const c of wanted) {
      if (loaded[c.id] || requests.current.has(c.id) || budget-- <= 0) continue;
      const controller = new AbortController();
      requests.current.set(c.id, controller);
      const url = urls[`../../assets/world/${c.id}.json`];
      fetch(url, { signal: controller.signal })
        .then((r) => {
          if (!r.ok) throw Error("sector unavailable");
          return r.json();
        })
        .then((data) => {
          if (
            data.id !== c.id ||
            !Array.isArray(data.props) ||
            data.props.some(
              (p: Prop) =>
                ![p.x, p.y, p.z, p.size].every(Number.isFinite) ||
                p.size <= 0 ||
                p.size > 40 ||
                !["tree", "rock", "building"].includes(p.kind),
            )
          )
            throw Error("Invalid sector");
          return data.props as Prop[];
        })
        .catch(() => {
          if (controller.signal.aborted) return null;
          s.failed++;
          return generateChunk(c.cx, c.cz);
        })
        .then((props) => {
          if (props && desired.current.has(c.id))
            setLoaded((old) => ({ ...old, [c.id]: props }));
        })
        .finally(() => {
          if (requests.current.get(c.id) === controller)
            requests.current.delete(c.id);
        });
    }
    s.active = Object.keys(loaded).length;
    s.pending = requests.current.size;
    s.x = p.x;
    s.z = p.z;
    s.region = regionAt(p.x, p.z).name;
    s.surface = surfaceAt(p.x, p.z);
    s.sound =
      Math.abs(p.x + 400) < 11 && Math.abs(p.z + 140) < 50
        ? "tunnel"
        : regionAt(p.x, p.z).sound;
    s.discovered.add(regionAt(p.x, p.z).id);
    for (const l of landmarks)
      if (Math.hypot(l.x - p.x, l.z - p.z) < 45) s.discovered.add(l.id);
    const check = checkpoints[s.ground % checkpoints.length];
    if (Math.hypot(check.x - p.x, check.z - p.z) < 16 && p.contacts > 0)
      s.ground++;
    const air = airRoute[s.air % airRoute.length];
    const dx = p.x - last.current.x,
      dz = p.z - last.current.z,
      length = dx * dx + dz * dz,
      t = length
        ? Math.max(
            0,
            Math.min(
              1,
              ((air.x - last.current.x) * dx + (air.z - last.current.z) * dz) /
                length,
            ),
          )
        : 0;
    if (
      Math.hypot(
        last.current.x + t * dx - air.x,
        last.current.z + t * dz - air.z,
      ) < 14 &&
      Math.abs(p.y - air.y) < 14 &&
      p.flightPhase === "flying"
    )
      s.air++;
    for (const l of landmarks)
      if (Math.hypot(l.x - p.x, l.z - p.z) < 12) s.collectibles.add(l.id);
    s.warning =
      Math.max(Math.abs(p.x), Math.abs(p.z)) > WORLD.soft
        ? "World edge · turn toward the valley"
        : "";
    last.current = { x: p.x, z: p.z };
  });
  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider
          args={[
            terrain.attributes.position.array as Float32Array,
            terrain.index!.array as Uint32Array,
          ]}
        />
        <DetailedTerrain fallback={terrain} />
      </RigidBody>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider
          args={[
            road.attributes.position.array as Float32Array,
            road.index!.array as Uint32Array,
          ]}
        />
        <mesh geometry={road} receiveShadow>
          <meshStandardMaterial map={maps.asphalt} side={2} roughness={0.92} />
        </mesh>
      </RigidBody>
      {Object.entries(loaded).map(([id, props]) => (
        <Sector
          key={id}
          props={props}
          box={box}
          cone={cone}
          rock={rock}
          physics={near.includes(id)}
        />
      ))}
      <mesh geometry={markings}>
        <meshBasicMaterial color="#fff0be" side={2} />
      </mesh>
      <Features />
      {landmarks
        .filter((l) => !s.collectibles.has(l.id))
        .map((l) => (
          <mesh key={l.id} position={[l.x, heightAt(l.x, l.z) + 4, l.z]}>
            <octahedronGeometry args={[2]} />
            <meshBasicMaterial color="#ffd36a" />
          </mesh>
        ))}
      {checkpoints.map((c, i) => (
        <mesh
          key={i}
          position={[c.x, heightAt(c.x, c.z) + 0.3, c.z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[12, 13, 20]} />
          <meshBasicMaterial
            color={i === s.ground % checkpoints.length ? "#ffd36a" : "#62e6ef"}
          />
        </mesh>
      ))}
      {airRoute.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]}>
          <torusGeometry args={[14, 0.4, 5, 24]} />
          <meshBasicMaterial
            color={i === s.air % airRoute.length ? "#ffd36a" : "#62e6ef"}
          />
        </mesh>
      ))}
    </group>
  );
}
