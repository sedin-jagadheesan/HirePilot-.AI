import * as faceDetection from "@tensorflow-models/face-detection";
import "@tensorflow/tfjs-backend-webgl";

let detectorPromise: Promise<faceDetection.FaceDetector> | null = null;
let previousCenter: { x: number; y: number } | null = null;

async function loadDetector() {
  if (!detectorPromise) {
    detectorPromise = faceDetection.createDetector(faceDetection.SupportedModels.MediaPipeFaceDetector, {
      runtime: "tfjs",
      maxFaces: 2
    });
  }
  return detectorPromise;
}

export async function analyzeVideoFrame(video: HTMLVideoElement) {
  const detector = await loadDetector();
  const faces = await detector.estimateFaces(video, { flipHorizontal: true });
  const width = video.videoWidth || 1;
  const height = video.videoHeight || 1;

  if (faces.length === 0) {
    previousCenter = null;
    return {
      faceCount: 0,
      facePresent: false,
      centeredScore: 0,
      stabilityScore: 0
    };
  }

  const face = faces[0];
  const box = face.box;
  const center = {
    x: box.xMin + box.width / 2,
    y: box.yMin + box.height / 2
  };

  const centerDistance = Math.sqrt(
    Math.pow(center.x - width / 2, 2) + Math.pow(center.y - height / 2, 2)
  );
  const centeredScore = Math.max(0, 100 - (centerDistance / Math.max(width, height)) * 140);

  const stabilityDelta = previousCenter
    ? Math.sqrt(Math.pow(center.x - previousCenter.x, 2) + Math.pow(center.y - previousCenter.y, 2))
    : 0;
  previousCenter = center;

  return {
    faceCount: faces.length,
    facePresent: true,
    centeredScore: Math.round(centeredScore),
    stabilityScore: Math.max(0, Math.round(100 - (stabilityDelta / Math.max(width, height)) * 220))
  };
}

