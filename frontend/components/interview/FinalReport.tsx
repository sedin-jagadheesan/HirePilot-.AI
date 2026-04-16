import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ResultRecord } from "@/services/api";

export function FinalReport({
  summary,
  results,
  status,
  statusReason
}: {
  summary: {
    overallScore: number;
    communicationScore: number;
    technicalScore: number;
    problemSolvingScore: number;
    behavioralScore: number;
    strengths: string[];
    improvements: string[];
    feedbackSummary: string;
    recommendation: string;
  };
  results: ResultRecord[];
  status: string;
  statusReason?: string | null;
}) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-3xl">Interview Summary</CardTitle>
            <Badge variant={status === "SELECTED" ? "success" : status === "REJECTED" || status === "TERMINATED" ? "destructive" : "info"}>
              {status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div><p className="text-sm text-muted-foreground">Overall</p><p className="text-3xl font-extrabold">{summary.overallScore}</p></div>
          <div><p className="text-sm text-muted-foreground">Communication</p><p className="text-3xl font-extrabold">{summary.communicationScore}</p></div>
          <div><p className="text-sm text-muted-foreground">Technical</p><p className="text-3xl font-extrabold">{summary.technicalScore}</p></div>
          <div><p className="text-sm text-muted-foreground">Problem Solving</p><p className="text-3xl font-extrabold">{summary.problemSolvingScore}</p></div>
          <div><p className="text-sm text-muted-foreground">Behavioral Fit</p><p className="text-3xl font-extrabold">{summary.behavioralScore}</p></div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Strengths</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {summary.strengths.map((item, index) => <p key={`${item}-${index}`} className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">{item}</p>)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Improvements</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {summary.improvements.map((item, index) => <p key={`${item}-${index}`} className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">{item}</p>)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Round Breakdown</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {results.map((result) => (
            <div key={result.id} className="rounded-[1.5rem] border border-border/60 bg-background/70 p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{result.round?.name ?? "Round"}</p>
                <p className="text-lg font-bold">{result.score}</p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{String((result.evaluationData as Record<string, unknown>)?.feedback_summary ?? "")}</p>
            </div>
          ))}
          {statusReason ? <p className="text-sm text-muted-foreground">Final status reason: {statusReason}</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}

