import { RefObject, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { api } from "@/services/api";
import { analyzeVideoFrame } from "@/utils/faceDetection";

type ViolationType = "TAB_SWITCH" | "WINDOW_BLUR" | "FACE_NOT_VISIBLE" | "MULTIPLE_FACES";

type ProctoringMetrics = {
  eye_contact_score: number;
  face_presence_score: number;
  stability_score: number;
  engagement_score: number;
  communication_score: number;
  filler_word_count: number;
};

const initialMetrics: ProctoringMetrics = {
  eye_contact_score: 0,
  face_presence_score: 0,
  stability_score: 0,
  engagement_score: 0,
  communication_score: 70,
  filler_word_count: 0
};

export function useProctoring(options: {
  candidateId?: string;
  videoRef: RefObject<HTMLVideoElement>;
  enabled: boolean;
}) {
  const [violationCounts, setViolationCounts] = useState<Record<ViolationType, number>>({
    TAB_SWITCH: 0,
    WINDOW_BLUR: 0,
    FACE_NOT_VISIBLE: 0,
    MULTIPLE_FACES: 0
  });
  const [liveMetrics, setLiveMetrics] = useState<ProctoringMetrics>(initialMetrics);
  const [terminated, setTerminated] = useState(false);
  const lastViolationRef = useRef<Record<ViolationType, number>>({
    TAB_SWITCH: 0,
    WINDOW_BLUR: 0,
    FACE_NOT_VISIBLE: 0,
    MULTIPLE_FACES: 0
  });
  const throttleRef = useRef<Record<ViolationType, number>>({
    TAB_SWITCH: 0,
    WINDOW_BLUR: 0,
    FACE_NOT_VISIBLE: 0,
    MULTIPLE_FACES: 0
  });

  async function recordViolation(type: ViolationType) {
    if (!options.candidateId || !options.enabled) return;

    const now = Date.now();
    if (now - throttleRef.current[type] < 4000) {
      return;
    }
    throttleRef.current[type] = now;

    const nextCount = lastViolationRef.current[type] + 1;
    lastViolationRef.current[type] = nextCount;
    setViolationCounts((current) => ({ ...current, [type]: nextCount }));

    const severity = nextCount >= 2 ? "CRITICAL" : "WARNING";
    const message =
      nextCount === 1
        ? `${type.replaceAll("_", " ").toLowerCase()} detected. Please stay focused on the interview.`
        : nextCount === 2
          ? `${type.replaceAll("_", " ").toLowerCase()} happened again. One more event will terminate the session.`
          : `${type.replaceAll("_", " ").toLowerCase()} limit reached.`;

    toast.error(message);

    try {
      const response = await api.proctoring.logEvent({
        candidate_id: options.candidateId,
        event_type: type,
        severity
      });

      if (response.terminated) {
        setTerminated(true);
      }
    } catch {
      // Client-side feedback still protects the user experience if the network briefly drops.
    }
  }

  useEffect(() => {
    if (!options.enabled) return;

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        void recordViolation("TAB_SWITCH");
      }
    };

    const onBlur = () => {
      void recordViolation("WINDOW_BLUR");
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onBlur);
    };
  }, [options.enabled, options.candidateId]);

  useEffect(() => {
    if (!options.enabled || !options.videoRef.current) return;

    const interval = window.setInterval(async () => {
      if (!options.videoRef.current) return;

      try {
        const result = await analyzeVideoFrame(options.videoRef.current);
        setLiveMetrics((current) => ({
          ...current,
          eye_contact_score: result.centeredScore,
          face_presence_score: result.facePresent ? 100 : 0,
          stability_score: result.stabilityScore,
          engagement_score: Math.round((result.centeredScore + result.stabilityScore + (result.facePresent ? 100 : 0)) / 3)
        }));

        if (!result.facePresent) {
          void recordViolation("FACE_NOT_VISIBLE");
        } else if (result.faceCount > 1) {
          void recordViolation("MULTIPLE_FACES");
        }
      } catch {
        // Silent retry. We do not want transient detector failures to break the interview.
      }
    }, 3000);

    return () => {
      window.clearInterval(interval);
    };
  }, [options.enabled, options.videoRef]);

  return {
    violationCounts,
    liveMetrics,
    terminated,
    setLiveMetrics
  };
}

