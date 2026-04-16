import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { CandidateTable } from "@/components/hr/CandidateTable";
import { EmailInvitePanel } from "@/components/hr/EmailInvitePanel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { api, CandidateRecord, InterviewRecord } from "@/services/api";

export default function HrCandidatesPage() {
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [selectedInterviewId, setSelectedInterviewId] = useState("");
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);

  async function refreshCandidates(interviewId: string) {
    const items = await api.candidates.list(interviewId);
    setCandidates(items);
  }

  useEffect(() => {
    api.interviews.list().then((items) => {
      setInterviews(items);
      if (items[0]) {
        setSelectedInterviewId(items[0].id);
        void refreshCandidates(items[0].id);
      }
    });
  }, []);

  return (
    <MainLayout title="Candidates">
      <Card>
        <CardHeader>
          <CardTitle>Interview Selection</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedInterviewId}
            onChange={(event) => {
              setSelectedInterviewId(event.target.value);
              void refreshCandidates(event.target.value);
            }}
            options={interviews.map((interview) => ({ value: interview.id, label: interview.name }))}
          />
        </CardContent>
      </Card>
      <EmailInvitePanel interviewId={selectedInterviewId} onComplete={() => void refreshCandidates(selectedInterviewId)} />
      <CandidateTable candidates={candidates} />
    </MainLayout>
  );
}

