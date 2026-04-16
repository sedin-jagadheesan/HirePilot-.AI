import { PerformanceLineChart } from "@/components/charts/PerformanceLineChart";
import { RoundScoreBarChart } from "@/components/charts/RoundScoreBarChart";
import { PassFailPieChart } from "@/components/charts/PassFailPieChart";
import { ConversionFunnelChart } from "@/components/charts/ConversionFunnelChart";
import { TerminationBreakdownChart } from "@/components/charts/TerminationBreakdownChart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function AnalyticsDashboard({ analytics }: { analytics: any }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <ConversionFunnelChart
          data={[
            { stage: "Invited", value: analytics.conversionFunnel?.invited ?? 0 },
            { stage: "Started", value: analytics.conversionFunnel?.started ?? 0 },
            { stage: "Completed", value: analytics.conversionFunnel?.completed ?? 0 },
            { stage: "Selected", value: analytics.conversionFunnel?.selected ?? 0 }
          ]}
        />
        <PassFailPieChart
          data={[
            { name: "Pass", value: analytics.passFailDistribution?.pass ?? 0 },
            { name: "Fail", value: analytics.passFailDistribution?.fail ?? 0 },
            { name: "Terminated", value: analytics.passFailDistribution?.terminated ?? 0 }
          ]}
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <RoundScoreBarChart data={analytics.roundScoreBreakdown ?? []} />
        <TerminationBreakdownChart data={analytics.terminationBreakdown ?? []} />
      </div>
      <PerformanceLineChart
        data={(analytics.performanceTimeline ?? []).map((item: any) => ({
          label: item.label,
          score: item.score
        }))}
      />
      <Card>
        <CardHeader>
          <CardTitle>Candidate Insights</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(analytics.candidateMetrics ?? []).map((candidate: any) => (
            <div key={candidate.candidateId} className="rounded-[1.5rem] border border-border/60 bg-background/70 p-4">
              <p className="font-semibold">{candidate.email}</p>
              <p className="mt-2 text-sm text-muted-foreground">Overall {candidate.overallScore}</p>
              <p className="text-sm text-muted-foreground">Communication {candidate.communicationScore}</p>
              <p className="text-sm text-muted-foreground">Behavior {candidate.behaviorScore}</p>
              <p className="text-sm text-muted-foreground">Engagement {candidate.engagementScore}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
