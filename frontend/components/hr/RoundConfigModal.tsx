import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { InterviewRound } from "@/services/api";

const typeOptions = [
  "RESUME",
  "DSA",
  "CODING",
  "SQL",
  "TECHNICAL",
  "HR",
  "BEHAVIORAL"
].map((value) => ({ value, label: value }));

const difficultyOptions = ["EASY", "MEDIUM", "HARD"].map((value) => ({ value, label: value }));

export function RoundConfigModal({
  open,
  round,
  onSave,
  onClose
}: {
  open: boolean;
  round: InterviewRound | null;
  onSave: (round: InterviewRound) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<InterviewRound>(
    round ?? {
      name: "",
      type: "TECHNICAL",
      difficulty: "MEDIUM",
      timeLimit: 30,
      passingScore: 60,
      order: 1,
      questions: []
    }
  );

  useEffect(() => {
    setForm(
      round ?? {
        name: "",
        type: "TECHNICAL",
        difficulty: "MEDIUM",
        timeLimit: 30,
        passingScore: 60,
        order: 1,
        questions: []
      }
    );
  }, [round]);

  return (
    <Modal open={open} title={round ? "Edit Round" : "Add Round"} onClose={onClose}>
      <div className="grid gap-4 md:grid-cols-2">
        <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Round name" />
        <Select
          value={form.type}
          onChange={(event) => setForm({ ...form, type: event.target.value as InterviewRound["type"] })}
          options={typeOptions}
        />
        <Select
          value={form.difficulty}
          onChange={(event) => setForm({ ...form, difficulty: event.target.value as InterviewRound["difficulty"] })}
          options={difficultyOptions}
        />
        <Input
          type="number"
          value={form.timeLimit}
          onChange={(event) => setForm({ ...form, timeLimit: Number(event.target.value) })}
          placeholder="Time limit"
        />
        <Input
          type="number"
          value={form.passingScore}
          onChange={(event) => setForm({ ...form, passingScore: Number(event.target.value) })}
          placeholder="Passing score"
        />
        <Input
          type="number"
          value={form.order}
          onChange={(event) => setForm({ ...form, order: Number(event.target.value) })}
          placeholder="Order"
        />
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={() => onSave(form)}>Save Round</Button>
      </div>
    </Modal>
  );
}

