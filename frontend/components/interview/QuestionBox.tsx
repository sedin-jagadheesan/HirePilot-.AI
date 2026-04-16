import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function QuestionBox({
  question,
  questionIndex,
  totalQuestions,
  timeLabel
}: {
  question: { text: string } | null;
  questionIndex: number;
  totalQuestions: number;
  timeLabel: string;
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Question {Math.min(questionIndex + 1, totalQuestions)} of {totalQuestions}</span>
          <span className="text-sm font-medium text-muted-foreground">{timeLabel}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-lg leading-8">{question?.text ?? "Waiting for question..."}</p>
      </CardContent>
    </Card>
  );
}

