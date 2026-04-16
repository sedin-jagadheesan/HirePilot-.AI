import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { AnalyticsDashboard } from "@/components/hr/AnalyticsDashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { api, InterviewRecord } from "@/services/api";

export default function HrAnalyticsPage() {
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [selectedInterviewId, setSelectedInterviewId] = useState("");
  const [analytics, setAnalytics] = useState<any>(null);

  useEffect(() => {
    api.interviews.list().then((items) => {
      setInterviews(items);
      if (items[0]) {
        setSelectedInterviewId(items[0].id);
        api.analytics.interview(items[0].id).then(setAnalytics).catch(() => undefined);
      }
    });
  }, []);

  return (
    <MainLayout title="Analytics">
      <Card>
        <CardHeader>
          <CardTitle>Analytics Scope</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedInterviewId}
            onChange={(event) => {
              setSelectedInterviewId(event.target.value);
              api.analytics.interview(event.target.value).then(setAnalytics).catch(() => undefined);
            }}
            options={interviews.map((interview) => ({ value: interview.id, label: interview.name }))}
          />
        </CardContent>
      </Card>
      {analytics ? <AnalyticsDashboard analytics={analytics} /> : <div>Loading analytics...</div>}
    </MainLayout>
  );
}

