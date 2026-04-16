import { useEffect, useState } from "react";
import { Mic, Send, Square } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useSpeech } from "@/hooks/useSpeech";

export function AnswerInput({
  onSubmit,
  disabled
}: {
  onSubmit: (answer: string) => Promise<void>;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const { isRecording, loading, transcript, setTranscript, startRecording, stopRecording, reset } = useSpeech();

  useEffect(() => {
    if (transcript) {
      setValue(transcript);
    }
  }, [transcript]);

  async function handleSubmit() {
    if (!value.trim()) return;
    await onSubmit(value);
    setValue("");
    setTranscript("");
    reset();
  }

  return (
    <div className="rounded-[1.5rem] border border-border/60 bg-background/80 p-4">
      <textarea
        className="min-h-[180px] w-full rounded-[1.25rem] border border-border bg-white/70 p-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 dark:bg-slate-950/50"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Write your answer here or record it using the microphone."
        disabled={disabled}
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          onClick={() => (isRecording ? stopRecording().catch(() => undefined) : startRecording().catch(() => undefined))}
          disabled={disabled || loading}
        >
          {isRecording ? <Square className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
          {isRecording ? "Stop & Transcribe" : "Voice Answer"}
        </Button>
        <Button onClick={() => void handleSubmit()} disabled={disabled || !value.trim()}>
          <Send className="mr-2 h-4 w-4" />
          Submit Answer
        </Button>
      </div>
    </div>
  );
}

