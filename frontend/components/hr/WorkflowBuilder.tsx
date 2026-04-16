import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useWorkflow } from "@/hooks/useWorkflow";
import { InterviewRound } from "@/services/api";

export function WorkflowBuilder({
  interviewId,
  rounds
}: {
  interviewId?: string;
  rounds: InterviewRound[];
}) {
  const { rules, loading, createRule, deleteRule } = useWorkflow(interviewId);
  const [form, setForm] = useState({
    round_id: "",
    condition_field: "ROUND_SCORE",
    operator: "GTE",
    threshold: 60,
    action: "PROGRESS",
    priority: 0
  });

  const roundOptions = useMemo(
    () => [{ value: "", label: "Any round" }, ...rounds.map((round) => ({ value: round.id ?? "", label: round.name }))],
    [rounds]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workflow Builder</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          <Select value={form.round_id} onChange={(event) => setForm({ ...form, round_id: event.target.value })} options={roundOptions} />
          <Select
            value={form.condition_field}
            onChange={(event) => setForm({ ...form, condition_field: event.target.value })}
            options={[
              { value: "ROUND_SCORE", label: "Round score" },
              { value: "COMMUNICATION_SCORE", label: "Communication" },
              { value: "BEHAVIOR_SCORE", label: "Behavior" },
              { value: "ENGAGEMENT_SCORE", label: "Engagement" },
              { value: "FINAL_SCORE", label: "Final score" }
            ]}
          />
          <Select
            value={form.operator}
            onChange={(event) => setForm({ ...form, operator: event.target.value })}
            options={[
              { value: "GTE", label: ">=" },
              { value: "GT", label: ">" },
              { value: "LTE", label: "<=" },
              { value: "LT", label: "<" },
              { value: "EQ", label: "=" }
            ]}
          />
          <Input type="number" value={form.threshold} onChange={(event) => setForm({ ...form, threshold: Number(event.target.value) })} />
          <Select
            value={form.action}
            onChange={(event) => setForm({ ...form, action: event.target.value })}
            options={[
              { value: "PROGRESS", label: "Progress" },
              { value: "REJECT", label: "Reject" },
              { value: "SELECT", label: "Select" },
              { value: "SHORTLIST", label: "Shortlist" }
            ]}
          />
          <Button
            onClick={async () => {
              if (!interviewId) return;
              await createRule({
                interview_id: interviewId,
                round_id: form.round_id || null,
                condition_field: form.condition_field,
                operator: form.operator,
                threshold: form.threshold,
                action: form.action,
                priority: form.priority
              });
            }}
          >
            Add Rule
          </Button>
        </div>

        <div className="space-y-3">
          {loading ? <p className="text-sm text-muted-foreground">Loading rules...</p> : null}
          {rules.map((rule) => (
            <div key={rule.id} className="flex items-center justify-between rounded-[1.5rem] border border-border/60 bg-background/70 px-4 py-4">
              <p className="text-sm font-medium">
                IF {rule.conditionField} {rule.operator} {rule.threshold} THEN {rule.action}
              </p>
              <Button variant="ghost" size="sm" onClick={() => void deleteRule(rule.id)}>
                Remove
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

