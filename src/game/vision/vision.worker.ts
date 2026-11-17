import {
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";
let detector: HandLandmarker | PoseLandmarker | null = null,
  mode = "hands";
self.onmessage = async (e) => {
  try {
    if (e.data.type === "init") {
      mode = e.data.mode;
      const files = await FilesetResolver.forVisionTasks("/vision");
      files.wasmLoaderPath = "/vision/vision_wasm_module_internal.js";
      files.wasmBinaryPath = "/vision/vision_wasm_module_internal.wasm";
      const options = {
        baseOptions: {
          modelAssetPath:
            mode === "hands" ? "/vision/hand.task" : "/vision/pose.task",
          delegate: "CPU" as const,
        },
        runningMode: "VIDEO" as const,
      };
      detector =
        mode === "hands"
          ? await HandLandmarker.createFromOptions(files, {
              ...options,
              numHands: 2,
              minHandDetectionConfidence: 0.65,
              minTrackingConfidence: 0.65,
            })
          : await PoseLandmarker.createFromOptions(files, {
              ...options,
              numPoses: 1,
              minPoseDetectionConfidence: 0.65,
              minTrackingConfidence: 0.65,
            });
      self.postMessage({ type: "ready" });
    } else if (e.data.type === "frame") {
      const start = performance.now(),
        frame = e.data.frame as ImageBitmap;
      try {
        if (!detector) return;
        const result = detector.detectForVideo(frame, e.data.time);
        self.postMessage({
          type: "result",
          landmarks: result.landmarks,
          ms: performance.now() - start,
          time: e.data.time,
        });
      } finally {
        frame.close();
      }
    }
  } catch (error) {
    self.postMessage({ type: "error", message: String(error) });
  }
};
