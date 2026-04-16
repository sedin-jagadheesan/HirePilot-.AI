import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { ResultsTable } from "@/components/hr/ResultsTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { api, InterviewRecord, ResultRecord } from "@/services/api";

export default function HrResultsPage() {
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [selectedInterviewId, setSelectedInterviewId] = useState("");
  const [results, setResults] = useState<ResultRecord[]>([]);

  useEffect(() => {
    api.interviews.list().then((items) => {
      setInterviews(items);
      if (items[0]) {
        setSelectedInterviewId(items[0].id);
        api.results.list(items[0].id).then(setResults).catch(() => undefined);
      }
    });
  }, []);

  return (
    <MainLayout title="Results">
      <Card>
        <CardHeader>
          <CardTitle>Interview Results</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedInterviewId}
            onChange={(event) => {
              setSelectedInterviewId(event.target.value);
              api.results.list(event.target.value).then(setResults).catch(() => undefined);
            }}
            options={interviews.map((interview) => ({ value: interview.id, label: interview.name }))}
          />
        </CardContent>
      </Card>
      <ResultsTable results={results} />
    </MainLayout>
  );
}

