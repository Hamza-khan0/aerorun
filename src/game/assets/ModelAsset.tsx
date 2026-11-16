import { Component, Suspense, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
class AssetBoundary extends Component<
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
function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene.clone(true)} dispose={null} />;
}
/** Shared GLTF cache owns geometry/materials; clone only the scene graph per instance. */
export function ModelAsset({
  url,
  fallback,
}: {
  url: string;
  fallback: ReactNode;
}) {
  return (
    <AssetBoundary key={url} fallback={fallback}>
      <Suspense fallback={fallback}>
        <Model url={url} />
      </Suspense>
    </AssetBoundary>
  );
}
