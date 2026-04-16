import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function RoundScoreBarChart({
  data
}: {
  data: Array<{ roundName: string; averageScore: number }>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Round Score Breakdown</CardTitle>
      </CardHeader>
      <CardContent className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
            <XAxis dataKey="roundName" />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Bar dataKey="averageScore" fill="#0f9d68" radius={[10, 10, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

