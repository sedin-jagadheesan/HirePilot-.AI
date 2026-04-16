import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { ResultRecord } from "@/services/api";

export function ResultsTable({
  results
}: {
  results: ResultRecord[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Results</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Candidate</TableHead>
              <TableHead>Round</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Violations</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((result) => (
              <TableRow key={result.id}>
                <TableCell className="font-medium">{result.candidate?.email ?? "-"}</TableCell>
                <TableCell>{result.round?.name ?? "-"}</TableCell>
                <TableCell>{result.score}</TableCell>
                <TableCell>{new Date(result.createdAt).toLocaleString()}</TableCell>
                <TableCell>{result.violations?.reduce((sum, item) => sum + item.count, 0) ?? 0}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

