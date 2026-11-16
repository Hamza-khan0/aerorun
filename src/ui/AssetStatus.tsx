import { useProgress } from "@react-three/drei";
export function AssetStatus() {
  const { active, progress, errors } = useProgress();
  return active ? (
    <div className="asset-status" role="status">
      Loading Sunskip assets · {Math.round(progress)}%
    </div>
  ) : errors.length > 0 ? (
    <div className="asset-status" role="status">
      Using fallback visuals · gameplay remains available
    </div>
  ) : null;
}
