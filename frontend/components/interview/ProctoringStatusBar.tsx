import { Eye, ShieldAlert, Video } from "lucide-react";

export function ProctoringStatusBar({
  violationCounts,
  enabled
}: {
  violationCounts: Record<string, number>;
  enabled: boolean;
}) {
  const totalViolations = Object.values(violationCounts).reduce((sum, value) => sum + value, 0);

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[1.5rem] border border-border/60 bg-background/80 px-4 py-3 text-sm">
      <div className="inline-flex items-center gap-2">
        <Video className="h-4 w-4 text-primary" />
        Camera Active - No Recording
      </div>
      <div className="inline-flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 text-secondary" />
        {enabled ? "Proctoring Enabled" : "Proctoring Disabled"}
      </div>
      <div className="inline-flex items-center gap-2">
        <Eye className="h-4 w-4 text-emerald-600" />
        Violations: {totalViolations}
      </div>
    </div>
  );
}

