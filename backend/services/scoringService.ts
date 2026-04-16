import { calculateAverage, countFillerWords } from "../utils/helpers";

type Evaluation = {
  round_score: number;
  communication_score: number;
  technical_score: number;
  problem_solving_score: number;
  behavioral_score: number;
  strengths: string[];
  improvements: string[];
  recommendation: "Select" | "Reject" | "Review";
  feedback_summary: string;
};

type BehaviorData = {
  eye_contact_score: number;
  face_presence_score: number;
  stability_score: number;
  engagement_score: number;
  communication_score: number;
  filler_word_count?: number;
};

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function combineEvaluationWithBehavior(input: {
  evaluation: Evaluation;
  behaviorData: BehaviorData;
  transcript: string;
  responseSeconds?: number;
}) {
  const fillerWords = input.behaviorData.filler_word_count ?? countFillerWords(input.transcript);
  const behaviorComposite = calculateAverage([
    input.behaviorData.eye_contact_score,
    input.behaviorData.face_presence_score,
    input.behaviorData.stability_score,
    input.behaviorData.engagement_score,
    input.behaviorData.communication_score
  ]);

  const responsePenalty = input.responseSeconds && input.responseSeconds > 900 ? 4 : 0;
  const fillerPenalty = Math.min(fillerWords * 1.2, 8);

  const adjustedRoundScore = clamp(
    input.evaluation.round_score * 0.72 + behaviorComposite * 0.28 - fillerPenalty - responsePenalty
  );

  return {
    ...input.evaluation,
    round_score: adjustedRoundScore,
    behavior_score: behaviorComposite,
    filler_word_count: fillerWords,
    overall_signal: calculateAverage([
      adjustedRoundScore,
      input.evaluation.communication_score,
      input.evaluation.technical_score,
      input.evaluation.problem_solving_score,
      behaviorComposite
    ])
  };
}
