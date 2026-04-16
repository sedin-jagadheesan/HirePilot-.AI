import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PerformanceLineChart } from "@/components/charts/PerformanceLineChart";
import { ConversionFunnelChart } from "@/components/charts/ConversionFunnelChart";

export function Dashboard({
  data
}: {
  data: {
    metrics: { totalCandidates: number; activeInterviews: number; completed: number; terminated: number };
    conversionFunnel: { invited: number; started: number; completed: number; selected: number };
    recentActivity: Array<{ id: string; email: string; status: string; interview: { name: string } }>;
  };
}) {
  const cards = [
    { label: "Total Candidates", value: data.metrics.totalCandidates },
    { label: "Active Interviews", value: data.metrics.activeInterviews },
    { label: "Completed", value: data.metrics.completed },
    { label: "Terminated", value: data.metrics.terminated }
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">{card.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-extrabold">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <PerformanceLineChart
          data={data.recentActivity.map((item, index) => ({
            label: item.email.split("@")[0] || `C${index + 1}`,
            score: Math.max(20, 100 - index * 8)
          }))}
          title="Recent Candidate Momentum"
        />
        <ConversionFunnelChart
          data={[
            { stage: "Invited", value: data.conversionFunnel.invited },
            { stage: "Started", value: data.conversionFunnel.started },
            { stage: "Completed", value: data.conversionFunnel.completed },
            { stage: "Selected", value: data.conversionFunnel.selected }
          ]}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.recentActivity.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-2xl border border-border/60 bg-background/70 px-4 py-3">
              <div>
                <p className="font-semibold">{item.email}</p>
                <p className="text-sm text-muted-foreground">{item.interview.name}</p>
              </div>
              <div className="text-sm font-medium">{item.status}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

