import { createContext, useContext } from "react";
import type { Quality } from "../config";
export interface VisualQuality {
  quality: Quality;
  scale: number;
  adaptive: boolean;
}
export const VisualQualityContext = createContext<VisualQuality>({
  quality: "low",
  scale: 1,
  adaptive: true,
});
export const useVisualQuality = () => useContext(VisualQualityContext);
