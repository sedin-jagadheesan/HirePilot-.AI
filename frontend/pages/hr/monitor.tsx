import { useEffect, useMemo, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { LiveMonitoringDashboard } from "@/components/hr/LiveMonitoringDashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/hooks/useAuth";
import { useRealTimeMonitoring } from "@/hooks/useRealTimeMonitoring";
import { api, InterviewRecord } from "@/services/api";

export default function HrMonitorPage() {
  const { token } = useAuth();
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [selectedInterviewId, setSelectedInterviewId] = useState("");
  const [snapshot, setSnapshot] = useState<any[]>([]);
  const realtime = useRealTimeMonitoring(selectedInterviewId, token);

  useEffect(() => {
    api.interviews.list().then((items) => {
      setInterviews(items);
      if (items[0]) {
        setSelectedInterviewId(items[0].id);
        api.proctoring.live(items[0].id).then((data) => setSnapshot(data.candidates ?? [])).catch(() => undefined);
      }
    });
  }, []);

  const mergedFeed = useMemo(() => [...realtime.eventFeed, ...realtime.statusUpdates].slice(0, 50), [realtime.eventFeed, realtime.statusUpdates]);

  return (
    <MainLayout title="Live Monitor">
      <Card>
        <CardHeader>
          <CardTitle>Interview Monitor Scope</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedInterviewId}
            onChange={(event) => {
              setSelectedInterviewId(event.target.value);
              api.proctoring.live(event.target.value).then((data) => setSnapshot(data.candidates ?? [])).catch(() => undefined);
            }}
            options={interviews.map((interview) => ({ value: interview.id, label: interview.name }))}
          />
        </CardContent>
      </Card>
      <LiveMonitoringDashboard candidates={snapshot} feed={mergedFeed} />
    </MainLayout>
  );
}

