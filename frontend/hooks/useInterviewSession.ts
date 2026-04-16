import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CandidateInterviewSession, InterviewRound, ResultRecord, api } from "@/services/api";

type Phase = "link" | "otp" | "consent" | "interview" | "report";

type PendingFollowUp = {
  questionId?: string;
  prompt: string;
  baseAnswer: string;
};

const candidateStorageKey = "hirepilot_candidate_id";

function average(values: number[]) {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export function useInterviewSession(token?: string | null) {
  const [phase, setPhase] = useState<Phase>("link");
  const [candidateId, setCandidateId] = useState<string | null>(null);
  const [interview, setInterview] = useState<CandidateInterviewSession["interview"] | null>(null);
  const [currentRound, setCurrentRound] = useState<InterviewRound | null>(null);
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [status, setStatus] = useState<string>("INVITED");
  const [statusReason, setStatusReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answerPayload, setAnswerPayload] = useState<Array<{ question_id?: string; answer: string }>>([]);
  const [pendingFollowUp, setPendingFollowUp] = useState<PendingFollowUp | null>(null);
  const roundStartedAtRef = useRef<number>(Date.now());
  const behaviorMetricsRef = useRef({
    eye_contact_score: 0,
    face_presence_score: 0,
    stability_score: 0,
    engagement_score: 0,
    communication_score: 70,
    filler_word_count: 0
  });

  const applySession = useCallback((session: CandidateInterviewSession) => {
    setInterview(session.interview);
    setCurrentRound(session.current_round);
    setResults(session.results);
    setStatus(session.candidate.status);
    setStatusReason(session.candidate.status_reason ?? null);
    setQuestionIndex(0);
    setAnswerPayload([]);
    setPendingFollowUp(null);
    roundStartedAtRef.current = Date.now();

    if (typeof window !== "undefined") {
      window.localStorage.setItem(candidateStorageKey, session.candidate.id);
    }
    setCandidateId(session.candidate.id);

    if (["COMPLETED", "SELECTED", "REJECTED", "TERMINATED"].includes(session.candidate.status) || !session.current_round) {
      setPhase("report");
    } else if (session.candidate.consent_given_at) {
      setPhase("interview");
    } else {
      setPhase("consent");
    }
  }, []);

  const restoreSession = useCallback(async () => {
    const storedCandidateId =
      typeof window !== "undefined" ? window.localStorage.getItem(candidateStorageKey) : null;
    if (!storedCandidateId) return;

    setLoading(true);
    try {
      const session = await api.candidates.getSession(storedCandidateId);
      applySession(session);
    } catch {
      window.localStorage.removeItem(candidateStorageKey);
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  useEffect(() => {
    if (token) {
      setLoading(true);
      api.candidates
        .verifyLink(token)
        .then((response) => {
          setCandidateId(response.candidate_id);
          setInterview(response.interview);
          setStatus(response.status);
          setPhase("otp");
          if (typeof window !== "undefined") {
            window.localStorage.setItem(candidateStorageKey, response.candidate_id);
          }
        })
        .catch((caughtError) => {
          setError(caughtError instanceof Error ? caughtError.message : "The interview link could not be verified.");
        })
        .finally(() => setLoading(false));
      return;
    }

    void restoreSession();
  }, [restoreSession, token]);

  async function submitOtp(otp: string) {
    if (!candidateId) return;
    setLoading(true);
    setError(null);
    try {
      await api.candidates.verifyOtp(candidateId, otp);
      setPhase("consent");
      setStatus("VERIFIED");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  }

  async function acceptConsent(options: { cameraEnabled: boolean; microphoneEnabled: boolean }) {
    if (!candidateId) return;
    setLoading(true);
    setError(null);
    try {
      await api.candidates.saveConsent({
        candidate_id: candidateId,
        cameraEnabled: options.cameraEnabled,
        microphoneEnabled: options.microphoneEnabled,
        consentAccepted: true
      });
      const started = await api.candidates.startSession(candidateId);
      setInterview(started.interview);
      setCurrentRound(started.current_round);
      setStatus(started.status);
      setQuestionIndex(0);
      setAnswerPayload([]);
      setPendingFollowUp(null);
      roundStartedAtRef.current = Date.now();
      setPhase(started.current_round ? "interview" : "report");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to start the interview.");
    } finally {
      setLoading(false);
    }
  }

  function updateBehaviorMetrics(nextMetrics: Partial<typeof behaviorMetricsRef.current>) {
    behaviorMetricsRef.current = {
      ...behaviorMetricsRef.current,
      ...nextMetrics
    };
  }

  const activeQuestion = useMemo(() => {
    if (pendingFollowUp) {
      return {
        id: "follow-up",
        text: pendingFollowUp.prompt,
        type: "TEXT"
      };
    }
    return currentRound?.questions?.[questionIndex] ?? null;
  }, [currentRound, pendingFollowUp, questionIndex]);

  async function refreshAfterRound() {
    if (!candidateId) return;
    const session = await api.candidates.getSession(candidateId);
    applySession(session);
  }

  async function submitAnswer(answer: string) {
    if (!candidateId || !currentRound || !activeQuestion) return;

    const trimmedAnswer = answer.trim();
    if (!trimmedAnswer) return;

    setLoading(true);
    setError(null);

    try {
      if (pendingFollowUp) {
        const nextPayload = [
          ...answerPayload,
          {
            question_id: pendingFollowUp.questionId,
            answer: `${pendingFollowUp.baseAnswer}\n\nFollow-up: ${pendingFollowUp.prompt}\nResponse: ${trimmedAnswer}`
          }
        ];
        setPendingFollowUp(null);

        if (questionIndex >= currentRound.questions.length - 1) {
          await api.results.submit({
            candidate_id: candidateId,
            round_id: currentRound.id,
            transcript: nextPayload.map((item) => item.answer).join("\n\n"),
            behavior_data: behaviorMetricsRef.current,
            answer_payload: nextPayload,
            response_seconds: Math.round((Date.now() - roundStartedAtRef.current) / 1000)
          });
          await refreshAfterRound();
        } else {
          setAnswerPayload(nextPayload);
          setQuestionIndex((current) => current + 1);
        }
        return;
      }

      const baseQuestion = currentRound.questions[questionIndex];
      const shouldAttemptFollowUp = trimmedAnswer.length > 24;
      if (shouldAttemptFollowUp) {
        try {
          const followUp = await api.results.followUp({
            question: baseQuestion.text,
            answer: trimmedAnswer,
            round_type: currentRound.type
          });
          if (followUp && followUp.trim()) {
            setPendingFollowUp({
              questionId: baseQuestion.id,
              prompt: followUp.trim(),
              baseAnswer: trimmedAnswer
            });
            return;
          }
        } catch {
          // Fallback to standard progression if follow-up generation is unavailable.
        }
      }

      const nextPayload = [...answerPayload, { question_id: baseQuestion.id, answer: trimmedAnswer }];
      if (questionIndex >= currentRound.questions.length - 1) {
        await api.results.submit({
          candidate_id: candidateId,
          round_id: currentRound.id,
          transcript: nextPayload.map((item) => item.answer).join("\n\n"),
          behavior_data: behaviorMetricsRef.current,
          answer_payload: nextPayload,
          response_seconds: Math.round((Date.now() - roundStartedAtRef.current) / 1000)
        });
        await refreshAfterRound();
      } else {
        setAnswerPayload(nextPayload);
        setQuestionIndex((current) => current + 1);
      }
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to submit the answer.");
    } finally {
      setLoading(false);
    }
  }

  const finalSummary = useMemo(() => {
    const evaluationCards = results.map((result) => {
      const evaluation = (result.evaluationData as Record<string, unknown>) ?? {};
      const strengths = Array.isArray(evaluation.strengths) ? (evaluation.strengths as string[]) : [];
      const improvements = Array.isArray(evaluation.improvements) ? (evaluation.improvements as string[]) : [];
      return {
        score: result.score,
        communication: Number(evaluation.communication_score ?? 0),
        technical: Number(evaluation.technical_score ?? 0),
        problemSolving: Number(evaluation.problem_solving_score ?? 0),
        behavioral: Number(evaluation.behavioral_score ?? evaluation.behavior_score ?? 0),
        strengths,
        improvements,
        feedbackSummary: String(evaluation.feedback_summary ?? ""),
        recommendation: String(evaluation.recommendation ?? "Review")
      };
    });

    return {
      overallScore: average(evaluationCards.map((item) => item.score)),
      communicationScore: average(evaluationCards.map((item) => item.communication)),
      technicalScore: average(evaluationCards.map((item) => item.technical)),
      problemSolvingScore: average(evaluationCards.map((item) => item.problemSolving)),
      behavioralScore: average(evaluationCards.map((item) => item.behavioral)),
      strengths: evaluationCards.flatMap((item) => item.strengths).slice(0, 5),
      improvements: evaluationCards.flatMap((item) => item.improvements).slice(0, 5),
      feedbackSummary: evaluationCards.at(-1)?.feedbackSummary ?? "",
      recommendation: evaluationCards.at(-1)?.recommendation ?? "Review"
    };
  }, [results]);

  return {
    phase,
    candidateId,
    interview,
    currentRound,
    activeQuestion,
    questionIndex,
    totalQuestions: currentRound?.questions?.length ?? 0,
    results,
    status,
    statusReason,
    loading,
    error,
    finalSummary,
    pendingFollowUp,
    submitOtp,
    acceptConsent,
    submitAnswer,
    updateBehaviorMetrics,
    restoreSession
  };
}
