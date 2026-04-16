import { useRef, useState } from "react";
import { transcribeAudioBlob } from "@/utils/speechToText";

export function useSpeech() {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startRecording() {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to access the microphone.");
    }
  }

  async function stopRecording() {
    if (!mediaRecorderRef.current) {
      return "";
    }

    setLoading(true);
    const recorder = mediaRecorderRef.current;

    const transcriptValue = await new Promise<string>((resolve, reject) => {
      recorder.onstop = async () => {
        try {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          const text = await transcribeAudioBlob(blob);
          setTranscript(text);
          resolve(text);
        } catch (caughtError) {
          const message = caughtError instanceof Error ? caughtError.message : "Unable to transcribe audio.";
          setError(message);
          reject(caughtError);
        } finally {
          setLoading(false);
          setIsRecording(false);
          streamRef.current?.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          mediaRecorderRef.current = null;
        }
      };
      recorder.stop();
    });

    return transcriptValue;
  }

  function reset() {
    setTranscript("");
    setError(null);
  }

  return {
    isRecording,
    loading,
    transcript,
    setTranscript,
    error,
    startRecording,
    stopRecording,
    reset
  };
}

