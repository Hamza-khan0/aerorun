import { useEffect } from "react";
import { drivingAudio, tickAudio } from "./engine";
export function DrivingSound({ playing }: { playing: boolean }) {
  useEffect(() => {
    drivingAudio.setActive(playing);
    return () => drivingAudio.setActive(false);
  }, [playing]);
  useEffect(() => {
    const id = setInterval(tickAudio, 100);
    return () => {
      clearInterval(id);
      drivingAudio.dispose();
    };
  }, []);
  return null;
}
