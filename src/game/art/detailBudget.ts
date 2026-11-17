export function vehicleDetail(quality: string, scale: number, far: boolean) {
  return far
    ? "far"
    : quality === "low" || scale < 0.75
      ? "mid"
      : quality === "high" && scale >= 0.95
        ? "detail"
        : "hero";
}
