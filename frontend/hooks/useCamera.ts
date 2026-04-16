import { useEffect, useRef, useState } from "react";

export function useCamera(enabled = true) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [permission, setPermission] = useState<"idle" | "granted" | "denied">("idle");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
      streamRef.current = stream;
      setPermission("granted");
      setError(null);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setReady(true);
    } catch (caughtError) {
      setPermission("denied");
      setError(caughtError instanceof Error ? caughtError.message : "Unable to access the camera.");
      setReady(false);
    }
  }

  function stop() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setReady(false);
  }

  useEffect(() => {
    if (enabled) {
      void start();
    } else {
      stop();
    }

    return () => {
      stop();
    };
  }, [enabled]);

  return {
    videoRef,
    stream: streamRef.current,
    permission,
    error,
    ready,
    start,
    stop
  };
}

