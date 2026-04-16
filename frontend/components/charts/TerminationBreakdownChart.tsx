import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function TerminationBreakdownChart({
  data
}: {
  data: Array<{ reason: string; count: number }>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Termination Breakdown</CardTitle>
      </CardHeader>
      <CardContent className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
            <XAxis dataKey="reason" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#dc2626" radius={[10, 10, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

