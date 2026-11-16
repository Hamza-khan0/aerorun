import { useMemo, useEffect } from "react";
import {
  BoxGeometry,
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
} from "three";
import { trackSample, trackSegments } from "./track";
export function TrackMarkings() {
  const resource = useMemo(() => {
    const geometry = new BoxGeometry(0.14, 0.015, 1.7),
      material = new MeshBasicMaterial({ color: "#fff0be" }),
      mesh = new InstancedMesh(geometry, material, trackSegments / 2),
      dummy = new Object3D();
    for (let i = 0; i < trackSegments / 2; i++) {
      const p = trackSample(i * 2);
      dummy.position.set(p.x, 0.047, p.z);
      dummy.rotation.y = p.yaw;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new Color("#fff0be"));
    }
    mesh.computeBoundingSphere();
    return { geometry, material, mesh };
  }, []);
  useEffect(
    () => () => {
      resource.mesh.dispose();
      resource.geometry.dispose();
      resource.material.dispose();
    },
    [resource],
  );
  return <primitive object={resource.mesh} dispose={null} />;
}
