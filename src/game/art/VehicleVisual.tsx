import { vehicleDetail } from "./detailBudget";
import detailUrl from "../../assets/vehicles/kestrel-detail.glb?url";
import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial } from "three";
import heroUrl from "../../assets/vehicles/kestrel-hero.glb?url";
import midUrl from "../../assets/vehicles/kestrel-mid.glb?url";
import farUrl from "../../assets/vehicles/kestrel-far.glb?url";
import { vehiclePose as p } from "../vehicle/state";
import { drivingSettings as settings } from "../settings/settings";
import { paintStyles } from "./palette";
import { useVisualQuality } from "./qualityContext";
import { BoostExhaust } from "../vehicle/BoostExhaust";
class VehicleAssetBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function AssetVehicle({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const asset = useMemo(() => {
    const root = scene.clone(true),
      materials = new Map<string, MeshStandardMaterial>();
    root.traverse((o) => {
      if (o instanceof Mesh) {
        const source = o.material as MeshStandardMaterial;
        let mat = materials.get(source.name);
        if (!mat) {
          mat = source.clone();
          if (source.name === "Paint") {
            mat.metalness = 0.62;
            mat.roughness = 0.27;
            mat.envMapIntensity = 1.25;
          }
          if (source.name === "Glass") {
            mat.color.set("#182b33");
            mat.metalness = 0.8;
            mat.roughness = 0.13;
            mat.envMapIntensity = 1.5;
          }
          if (source.name === "Alloy") {
            mat.metalness = 0.92;
            mat.roughness = 0.23;
          }
          if (source.name === "Tire") {
            mat.color.set("#16191b");
            mat.metalness = 0;
            mat.roughness = 0.98;
          }
          if (source.name === "Mechanism") {
            mat.color.set("#343c41");
            mat.metalness = 0.7;
            mat.roughness = 0.48;
          }
          if (source.name === "Accent") {
            mat.metalness = 0.45;
            mat.roughness = 0.3;
          }

          materials.set(source.name, mat);
        }
        o.material = mat;
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const wheels = ["FL", "FR", "RL", "RR"].map((id) =>
      root.getObjectByName("Wheel_" + id)!,
    );
    wheels.forEach((w, i) => (w.position.y = 0.05 - p.wheelTravel[i]));
    return {
      root,
      materials,
      wheels,
      spins: wheels.map((w, i) =>
        w.getObjectByName("Spin_" + ["FL", "FR", "RL", "RR"][i])!,
      ),
      wings: ["L", "R"].map((id) => root.getObjectByName("Wing_" + id)!),
      flaps: ["L", "R"].map((id) => root.getObjectByName("Flap_" + id)!),
      jets: ["L", "R"].map((id) => root.getObjectByName("Jet_" + id)!),
      chassis: root.getObjectByName("Chassis")!,
    };
  }, [scene]);
  useEffect(() => () => asset.materials.forEach((m) => m.dispose()), [asset]);
  const live = useRef(asset);
  useLayoutEffect(() => {
    live.current = asset;
  }, [asset]);
  const color = useRef("");
  useFrame(({ clock }, delta) => {
    const { wheels, spins, wings, flaps, jets, chassis, materials } =
      live.current;
    const smoothing = 1 - Math.exp(-18 * Math.min(delta, 0.1));
    if (color.current !== settings.paint) {
      const style = paintStyles[settings.paint];
      materials.get("Paint")?.color.set(style.body);
      materials.get("Accent")?.color.set(style.accent);
      materials
        .get("Alloy")
        ?.color.set(settings.paint === "volt" ? "#848e85" : "#bcc2c6");
      color.current = settings.paint;
    }
    wheels.forEach((w, i) => {
      w.position.y += (0.05 - p.wheelTravel[i] - w.position.y) * smoothing;
      w.rotation.y = i < 2 ? p.steer : 0;
      spins[i].rotation.x = p.wheelSpin[i];
    });
    const deploy =
      p.wingDeployment * p.wingDeployment * (3 - 2 * p.wingDeployment);
    wings.forEach((w, i) => {
      const side = i === 0 ? -1 : 1;
      w.rotation.y = side * (1 - deploy) * 1.48;
      w.rotation.x = p.pitchAngle * 0.12;
      flaps[i].rotation.x = p.bankAngle * side * 0.25;
      jets[i].position.y = -0.08 - deploy * 0.18;
    });
    chassis.rotation.z +=
      (p.drift * p.steer * 0.05 - chassis.rotation.z) * smoothing;
    const glow = materials.get("JetGlow");
    if (glow) {
      glow.emissive.set(
        p.flightPhase === "deploying" || p.flightPhase === "retracting"
          ? "#ffb659"
          : "#31c9df",
      );
      glow.color.set(p.jetPower > 0.1 ? "#75c6df" : "#26333a");
      glow.emissiveIntensity = 0.03 + p.jetPower * 1.3 + p.boost * 1.8;
    }
    const paint = materials.get("Paint");
    if (paint) {
      paint.emissive.set("#ffdfad");
      paint.emissiveIntensity = p.impact * 0.25;
    }
    // Avoid independent animation mixers: physics deployment is the authoritative timeline.
    live.current.root.userData.vehicleArt ??= {
      model: "kestrel",
      lod:
        url === farUrl
          ? "far"
          : url === midUrl
            ? "mid"
            : url === detailUrl
              ? "detail"
              : "hero",
      deployment: 0,
      paint: settings.paint,
      time: 0,
    };
    Object.assign(live.current.root.userData.vehicleArt, {
      model: "kestrel",
      lod:
        url === farUrl
          ? "far"
          : url === midUrl
            ? "mid"
            : url === detailUrl
              ? "detail"
              : "hero",
      deployment: deploy,
      paint: settings.paint,
      time: clock.elapsedTime,
    });
  });
  return <primitive object={asset.root} dispose={null} />;
}
function VehicleFallback() {
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[1.65, 0.45, 3.15]} />
        <meshStandardMaterial color="#ff704f" />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[1.2, 0.5, 1.4]} />
        <meshStandardMaterial color="#173f59" />
      </mesh>
    </group>
  );
}
export function VehicleVisual() {
  const { quality, scale } = useVisualQuality();
  const [far, setFar] = useState(false);
  const timer = useRef(0);
  useFrame(({ camera }, delta) => {
    timer.current += delta;
    if (timer.current < 0.5) return;
    timer.current = 0;
    const distance = Math.hypot(
      camera.position.x - p.x,
      camera.position.y - p.y,
      camera.position.z - p.z,
    );
    if (distance > 52 && !far) setFar(true);
    else if (distance < 44 && far) setFar(false);
  });
  const url = { far: farUrl, mid: midUrl, hero: heroUrl, detail: detailUrl }[
    vehicleDetail(quality, scale, far)
  ];
  return (
    <group>
      <VehicleAssetBoundary key={url} fallback={<VehicleFallback />}>
        <Suspense fallback={<VehicleFallback />}>
          <AssetVehicle url={url} />
        </Suspense>
      </VehicleAssetBoundary>
      <BoostExhaust />
    </group>
  );
}
