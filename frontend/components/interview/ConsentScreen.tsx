import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";

export function ConsentScreen({
  cameraOptional,
  onContinue
}: {
  cameraOptional: boolean;
  onContinue: (options: { cameraEnabled: boolean; microphoneEnabled: boolean }) => Promise<void>;
}) {
  const [cameraEnabled, setCameraEnabled] = useState(!cameraOptional);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(true);

  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-3 text-2xl">
          <ShieldCheck className="h-6 w-6 text-primary" />
          Consent & Device Disclosure
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm leading-7 text-muted-foreground">
          Your microphone is used for live speech transcription. Camera analysis runs only in your browser to derive
          behavioral metrics. No raw video, images, or facial frames are stored or uploaded.
        </p>
        <div className="space-y-3">
          <Toggle checked={microphoneEnabled} onCheckedChange={setMicrophoneEnabled} label="Microphone enabled" />
          <Toggle checked={cameraEnabled} onCheckedChange={setCameraEnabled} label={cameraOptional ? "Enable camera (optional)" : "Enable camera"} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void onContinue({ cameraEnabled, microphoneEnabled })}>Start Interview</Button>
          {cameraOptional ? (
            <Button variant="outline" onClick={() => void onContinue({ cameraEnabled: false, microphoneEnabled: true })}>
              Skip Camera
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

