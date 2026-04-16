import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { MainLayout } from "@/components/layout/MainLayout";
import { EmailInvitePanel } from "@/components/hr/EmailInvitePanel";
import { PipelineBuilder } from "@/components/hr/PipelineBuilder";
import { RoundConfigModal } from "@/components/hr/RoundConfigModal";
import { SettingsPanel } from "@/components/hr/SettingsPanel";
import { TemplateCards } from "@/components/hr/TemplateCards";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { api, InterviewRecord, InterviewRound } from "@/services/api";
import { createTemplateRounds } from "@/utils/validators";

export default function HrInterviewsPage() {
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [editingInterviewId, setEditingInterviewId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [template, setTemplate] = useState("Custom Interview");
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE" | "ARCHIVED">("DRAFT");
  const [settings, setSettings] = useState({
    voiceAnswers: true,
    cameraOptional: false,
    proctoringEnabled: true,
    welcomeMessage: "Welcome to your AI interview."
  });
  const [rounds, setRounds] = useState<InterviewRound[]>(createTemplateRounds("Custom Interview"));
  const [editingRound, setEditingRound] = useState<InterviewRound | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  async function refreshInterviews() {
    const items = await api.interviews.list();
    setInterviews(items);
  }

  useEffect(() => {
    void refreshInterviews();
  }, []);

  const interviewOptions = useMemo(
    () => [{ value: "", label: "New interview" }, ...interviews.map((interview) => ({ value: interview.id, label: interview.name }))],
    [interviews]
  );

  async function loadInterview(interviewId: string) {
    if (!interviewId) {
      setEditingInterviewId(null);
      setName("");
      setTemplate("Custom Interview");
      setStatus("DRAFT");
      setSettings({
        voiceAnswers: true,
        cameraOptional: false,
        proctoringEnabled: true,
        welcomeMessage: "Welcome to your AI interview."
      });
      setRounds(createTemplateRounds("Custom Interview"));
      return;
    }

    const interview = await api.interviews.get(interviewId);
    setEditingInterviewId(interview.id);
    setName(interview.name);
    setTemplate(interview.template);
    setStatus(interview.status);
    setSettings({
      voiceAnswers: Boolean(interview.settings.voiceAnswers ?? true),
      cameraOptional: Boolean(interview.settings.cameraOptional ?? false),
      proctoringEnabled: Boolean(interview.settings.proctoringEnabled ?? true),
      welcomeMessage: String(interview.settings.welcomeMessage ?? "Welcome to your AI interview.")
    });
    setRounds(
      (interview.rounds ?? []).map((round) => ({
        id: round.id,
        name: round.name,
        type: round.type,
        difficulty: round.difficulty,
        timeLimit: round.timeLimit,
        passingScore: round.passingScore,
        order: round.order,
        questions: round.questions ?? []
      }))
    );
  }

  async function saveInterview() {
    const payload = {
      name,
      template,
      status,
      settings,
      rounds: rounds.map((round) => ({
        id: round.id,
        name: round.name,
        type: round.type,
        difficulty: round.difficulty,
        time_limit: round.timeLimit,
        passing_score: round.passingScore,
        order: round.order,
        questions: (round.questions ?? []).map((question) => ({
          text: question.text,
          type: question.type,
          correct_answer: question.correctAnswer ?? null,
          ai_generated: question.aiGenerated ?? false
        }))
      }))
    };

    const saved = editingInterviewId ? await api.interviews.update(editingInterviewId, payload) : await api.interviews.create(payload);
    toast.success("Interview saved.");
    await refreshInterviews();
    await loadInterview(saved.id);
  }

  async function generateQuestionsForRound(round: InterviewRound) {
    const questions = await api.interviews.generateQuestions(editingInterviewId ?? "temporary", {
      role: name || "General role",
      skills: [round.type, template],
      topics: [round.name],
      difficulty: round.difficulty,
      count: 4,
      type: round.type
    });

    setRounds((current) =>
      current.map((item) =>
        item.order === round.order
          ? {
              ...item,
              questions: questions.map((question, index) => ({
                id: `${item.order}-${index}`,
                text: question.text,
                type: question.type,
                correctAnswer: question.correctAnswer ?? null,
                aiGenerated: true
              }))
            }
          : item
      )
    );
    toast.success(`Generated questions for ${round.name}.`);
  }

  return (
    <MainLayout title="Interviews">
      <Card>
        <CardHeader>
          <CardTitle>Interview Workspace</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[1.4fr_1fr_0.8fr]">
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Interview name" />
          <Select value={editingInterviewId ?? ""} onChange={(event) => void loadInterview(event.target.value)} options={interviewOptions} />
          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            options={[
              { value: "DRAFT", label: "Draft" },
              { value: "ACTIVE", label: "Active" },
              { value: "ARCHIVED", label: "Archived" }
            ]}
          />
        </CardContent>
      </Card>

      <TemplateCards
        onSelect={(selectedTemplate) => {
          setTemplate(selectedTemplate);
          setRounds(createTemplateRounds(selectedTemplate));
        }}
      />

      <PipelineBuilder
        rounds={rounds}
        onChange={setRounds}
        onAddRound={() => {
          setEditingRound({
            name: "",
            type: "TECHNICAL",
            difficulty: "MEDIUM",
            timeLimit: 30,
            passingScore: 60,
            order: rounds.length + 1,
            questions: []
          });
          setModalOpen(true);
        }}
        onEditRound={(round) => {
          setEditingRound(round);
          setModalOpen(true);
        }}
        onDeleteRound={(round) => setRounds((current) => current.filter((item) => item.order !== round.order).map((item, index) => ({ ...item, order: index + 1 })))}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Question Configuration</CardTitle>
          <Button onClick={() => void saveInterview()}>{editingInterviewId ? "Update Interview" : "Create Interview"}</Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {rounds.map((round) => (
            <div key={round.order} className="rounded-[1.5rem] border border-border/60 bg-background/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{round.name}</p>
                  <p className="text-sm text-muted-foreground">{round.type} · {round.difficulty}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => void generateQuestionsForRound(round)} disabled={!editingInterviewId}>
                  AI Generate Questions
                </Button>
              </div>
              <textarea
                className="mt-4 min-h-[120px] w-full rounded-[1.25rem] border border-border bg-white/80 p-4 text-sm outline-none dark:bg-slate-950/50"
                value={(round.questions ?? []).map((question) => question.text).join("\n")}
                onChange={(event) =>
                  setRounds((current) =>
                    current.map((item) =>
                      item.order === round.order
                        ? {
                            ...item,
                            questions: event.target.value
                              .split("\n")
                              .map((value) => value.trim())
                              .filter(Boolean)
                              .map((value, index) => ({
                                id: `${item.order}-${index}`,
                                text: value,
                                type: "TEXT",
                                correctAnswer: null,
                                aiGenerated: false
                              }))
                          }
                        : item
                    )
                  )
                }
                placeholder="One question per line for manual question entry."
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <SettingsPanel settings={settings} onChange={setSettings} />

      {editingInterviewId ? <EmailInvitePanel interviewId={editingInterviewId} /> : null}

      <RoundConfigModal
        open={modalOpen}
        round={editingRound}
        onClose={() => setModalOpen(false)}
        onSave={(round) => {
          setRounds((current) => {
            const existing = current.find((item) => item.order === round.order);
            if (existing) {
              return current.map((item) => (item.order === round.order ? { ...round, questions: existing.questions ?? [] } : item));
            }
            return [...current, round].sort((left, right) => left.order - right.order);
          });
          setModalOpen(false);
        }}
      />
    </MainLayout>
  );
}

