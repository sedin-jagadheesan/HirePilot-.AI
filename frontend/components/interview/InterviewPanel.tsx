import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { AnswerInput } from "./AnswerInput";
import { CameraView } from "./CameraView";
import { ConsentScreen } from "./ConsentScreen";
import { FinalReport } from "./FinalReport";
import { ProctoringStatusBar } from "./ProctoringStatusBar";
import { QuestionBox } from "./QuestionBox";
import { WarningToast } from "./WarningToast";
import { useCamera } from "@/hooks/useCamera";
import { useInterviewSession } from "@/hooks/useInterviewSession";
import { useProctoring } from "@/hooks/useProctoring";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function InterviewPanel({ token }: { token?: string | null }) {
  const router = useRouter();
  const session = useInterviewSession(token);
  const [otp, setOtp] = useState("");
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const { videoRef, error: cameraError } = useCamera(session.phase === "interview" && cameraEnabled);
  const proctoringEnabled = Boolean(session.interview?.settings?.proctoringEnabled);
  const proctoring = useProctoring({
    candidateId: session.candidateId ?? undefined,
    videoRef,
    enabled: session.phase === "interview" && proctoringEnabled && cameraEnabled
  });

  useEffect(() => {
    session.updateBehaviorMetrics(proctoring.liveMetrics);
  }, [proctoring.liveMetrics, session]);

  useEffect(() => {
    if (proctoring.terminated) {
      void session.restoreSession();
    }
  }, [proctoring.terminated, session]);

  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (session.phase !== "interview" || !session.currentRound) return;
    setRemainingSeconds(session.currentRound.timeLimit * 60);
  }, [session.currentRound, session.phase]);

  useEffect(() => {
    if (session.phase !== "interview" || remainingSeconds <= 0) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((current) => current - 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [remainingSeconds, session.phase]);

  const violationWarning = useMemo(() => {
    const total = Object.values(proctoring.violationCounts).reduce((sum, value) => sum + value, 0);
    return total > 0 ? `Live proctoring warnings recorded: ${total}` : null;
  }, [proctoring.violationCounts]);

  if (session.phase === "otp") {
    return (
      <div className="mx-auto flex min-h-screen max-w-xl items-center justify-center p-6">
        <Card className="w-full">
          <CardHeader><CardTitle>Verify Your Interview Access</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Enter the one-time code sent to your email to continue.</p>
            <Input value={otp} onChange={(event) => setOtp(event.target.value)} placeholder="6-digit OTP" />
            <Button onClick={() => void session.submitOtp(otp)} disabled={session.loading}>
              {session.loading ? "Verifying..." : "Verify OTP"}
            </Button>
            {session.error ? <WarningToast message={session.error} /> : null}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (session.phase === "consent") {
    return (
      <div className="min-h-screen p-6">
        <ConsentScreen
          cameraOptional={Boolean(session.interview?.settings?.cameraOptional)}
          onContinue={async (options) => {
            setCameraEnabled(options.cameraEnabled);
            await session.acceptConsent(options);
          }}
        />
        {session.error ? <div className="mx-auto mt-4 max-w-3xl"><WarningToast message={session.error} /></div> : null}
      </div>
    );
  }

  if (session.phase === "report") {
    return (
      <div className="min-h-screen p-6">
        <FinalReport summary={session.finalSummary} results={session.results} status={session.status} statusReason={session.statusReason} />
        <div className="mt-6 flex justify-center">
          <Button variant="outline" onClick={() => router.push("/candidate/interview").catch(() => undefined)}>
            Return to interview page
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 lg:p-6">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <ProctoringStatusBar violationCounts={proctoring.violationCounts} enabled={proctoringEnabled && cameraEnabled} />
        {session.error ? <WarningToast message={session.error} /> : null}
        {violationWarning ? <WarningToast message={violationWarning} /> : null}

        <div className="grid gap-6 xl:grid-cols-[1.1fr_1.2fr_0.9fr]">
          <QuestionBox
            question={session.activeQuestion}
            questionIndex={session.questionIndex}
            totalQuestions={session.totalQuestions || 1}
            timeLabel={formatTime(Math.max(remainingSeconds, 0))}
          />
          <AnswerInput onSubmit={session.submitAnswer} disabled={session.loading || proctoring.terminated} />
          <CameraView videoRef={videoRef} enabled={cameraEnabled} error={cameraError} />
        </div>
      </div>
    </div>
  );
}
