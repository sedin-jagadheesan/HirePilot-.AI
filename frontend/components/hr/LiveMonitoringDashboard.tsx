import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";

export function LiveMonitoringDashboard({
  candidates,
  feed
}: {
  candidates: Array<Record<string, unknown>>;
  feed: Array<Record<string, unknown>>;
}) {
  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <Card>
        <CardHeader>
          <CardTitle>Active Candidates</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidates.map((candidate) => (
                <TableRow key={String(candidate.id)}>
                  <TableCell>{String(candidate.email ?? "-")}</TableCell>
                  <TableCell>{String(candidate.status ?? "-")}</TableCell>
                  <TableCell>{String(candidate.statusReason ?? "-")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Violation Feed</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {feed.map((event, index) => (
            <div key={`${String(event.candidateId)}-${index}`} className="rounded-2xl border border-border/60 bg-background/80 p-4">
              <p className="font-semibold">{String(event.candidateEmail ?? event.email ?? "Candidate")}</p>
              <p className="text-sm text-muted-foreground">
                {String(event.eventType ?? event.status ?? "Update")} · {String(event.severity ?? event.reason ?? "")}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

