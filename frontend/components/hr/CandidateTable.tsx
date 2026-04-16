import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { CandidateRecord } from "@/services/api";

function inviteVariant(status: CandidateRecord["inviteStatus"]): "success" | "destructive" | "warning" {
  if (status === "SENT") return "success";
  if (status === "FAILED") return "destructive";
  return "warning";
}

export function CandidateTable({
  candidates
}: {
  candidates: CandidateRecord[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Candidate Directory</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Invite</TableHead>
              <TableHead>Current Round</TableHead>
              <TableHead>Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {candidates.map((candidate) => (
              <TableRow key={candidate.id}>
                <TableCell className="font-medium">{candidate.email}</TableCell>
                <TableCell>{candidate.status}</TableCell>
                <TableCell>
                  <Badge variant={inviteVariant(candidate.inviteStatus)}>{candidate.inviteStatus}</Badge>
                </TableCell>
                <TableCell>{candidate.currentRoundOrder}</TableCell>
                <TableCell>{candidate.statusReason ?? "-"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
