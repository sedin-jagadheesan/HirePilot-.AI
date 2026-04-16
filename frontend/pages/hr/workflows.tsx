import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { WorkflowBuilder } from "@/components/hr/WorkflowBuilder";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { api, InterviewRecord } from "@/services/api";

export default function HrWorkflowsPage() {
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [selectedInterview, setSelectedInterview] = useState<InterviewRecord | null>(null);

  useEffect(() => {
    api.interviews.list().then(async (items) => {
      setInterviews(items);
      if (items[0]) {
        const interview = await api.interviews.get(items[0].id);
        setSelectedInterview(interview);
      }
    });
  }, []);

  return (
    <MainLayout title="Workflows">
      <Card>
        <CardHeader>
          <CardTitle>Interview Selection</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedInterview?.id ?? ""}
            onChange={(event) => {
              api.interviews.get(event.target.value).then(setSelectedInterview).catch(() => undefined);
            }}
            options={interviews.map((interview) => ({ value: interview.id, label: interview.name }))}
          />
        </CardContent>
      </Card>
      <WorkflowBuilder interviewId={selectedInterview?.id} rounds={selectedInterview?.rounds ?? []} />
    </MainLayout>
  );
}
