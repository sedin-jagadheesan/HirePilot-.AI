import { z } from "zod";
import { CandidateStatus, RoundType, ViolationType } from "@prisma/client";
import { prisma } from "../config/database";
import { AppError } from "../middleware/errorHandler";
import { generateFollowUpQuestion, generateStructuredEvaluation, transcribeAudio } from "../services/aiService";
import { deriveInsights } from "../services/insightsService";
import { assertBoundCandidateSession } from "../services/linkGenerationService";
import { notifyCandidateDecision, notifyHrCandidateCompleted } from "../services/notificationService";
import { combineEvaluationWithBehavior } from "../services/scoringService";
import { evaluateWorkflow } from "../services/workflowEngine";
import { emitCandidateSession, emitCandidateStatusUpdate } from "../socket";
import { parseSessionBinding } from "../utils/helpers";
import { resultSchemas, validateBody } from "../utils/validators";

const followUpSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
  round_type: z.nativeEnum(RoundType)
});

async function syncViolations(candidateId: string, resultId: string) {
  const grouped = await prisma.proctoringEvent.groupBy({
    by: ["eventType"],
    where: { candidateId },
    _count: {
      _all: true
    }
  });

  await prisma.violation.deleteMany({
    where: { resultId }
  });

  if (grouped.length > 0) {
    await prisma.violation.createMany({
      data: grouped.map((item) => ({
        resultId,
        type: item.eventType as unknown as ViolationType,
        count: item._count._all
      }))
    });
  }
}

async function applyDefaultOutcome(input: {
  candidateId: string;
  roundId: string;
  score: number;
}) {
  const candidate = await prisma.candidate.findUnique({
    where: { id: input.candidateId },
    include: {
      interview: {
        include: {
          creator: true,
          rounds: {
            orderBy: {
              order: "asc"
            }
          }
        }
      }
    }
  });

  const round = candidate?.interview.rounds.find((item) => item.id === input.roundId);
  if (!candidate || !round) {
    return null;
  }

  let status = candidate.status;
  let currentRoundOrder = candidate.currentRoundOrder;
  let statusReason = candidate.statusReason;

  if (input.score < round.passingScore) {
    status = CandidateStatus.REJECTED;
    statusReason = "low_score";
  } else {
    const nextRound = candidate.interview.rounds.find((item) => item.order === round.order + 1);
    if (nextRound) {
      status = CandidateStatus.IN_PROGRESS;
      currentRoundOrder = nextRound.order;
      statusReason = "Auto-progressed based on passing score.";
    } else {
      status = CandidateStatus.COMPLETED;
      statusReason = "All interview rounds completed.";
    }
  }

  const updated = await prisma.candidate.update({
    where: { id: candidate.id },
    data: {
      status,
      currentRoundOrder,
      statusReason
    }
  });

  if (([CandidateStatus.SELECTED, CandidateStatus.REJECTED, CandidateStatus.COMPLETED] as string[]).includes(status)) {
    await notifyCandidateDecision({
      email: candidate.email,
      interviewName: candidate.interview.name,
      status,
      score: input.score
    });
  }

  if (status === CandidateStatus.COMPLETED && candidate.interview.creator?.email) {
    await notifyHrCandidateCompleted({
      email: candidate.interview.creator.email,
      candidateEmail: candidate.email,
      interviewName: candidate.interview.name,
      score: input.score
    });
  }

  return updated;
}

export async function submitResult(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(resultSchemas.submit, req.body);
  const sessionBinding = parseSessionBinding({
    userAgent: req.get("user-agent"),
    ipAddress: req.ip
  });

  const candidate = await assertBoundCandidateSession(payload.candidate_id, sessionBinding);
  if (candidate.status === CandidateStatus.TERMINATED) {
    throw new AppError("This interview has already been terminated due to proctoring violations.", 409);
  }

  const round = candidate.interview.rounds.find((item) => item.id === payload.round_id);
  if (!round) {
    throw new AppError("Round not found for this interview.", 404);
  }

  const evaluation = await generateStructuredEvaluation({
    interviewName: candidate.interview.name,
    roundName: round.name,
    roundType: round.type,
    transcript: payload.transcript,
    answerPayload: payload.answer_payload,
    behaviorData: payload.behavior_data,
    responseSeconds: payload.response_seconds
  });

  const combined = combineEvaluationWithBehavior({
    evaluation,
    behaviorData: payload.behavior_data,
    transcript: payload.transcript,
    responseSeconds: payload.response_seconds
  });

  const insights = deriveInsights({
    ...payload.behavior_data,
    filler_word_count: combined.filler_word_count
  });

  const result = await prisma.result.upsert({
    where: {
      candidateId_roundId: {
        candidateId: candidate.id,
        roundId: payload.round_id
      }
    },
    update: {
      score: combined.round_score,
      transcript: payload.transcript,
      behaviorData: payload.behavior_data,
      evaluationData: {
        ...combined,
        behavior_data: payload.behavior_data,
        insights
      }
    },
    create: {
      candidateId: candidate.id,
      roundId: payload.round_id,
      score: combined.round_score,
      transcript: payload.transcript,
      behaviorData: payload.behavior_data,
      evaluationData: {
        ...combined,
        behavior_data: payload.behavior_data,
        insights
      }
    },
    include: {
      round: true,
      violations: true
    }
  });

  await syncViolations(candidate.id, result.id);

  const workflowDecision = await evaluateWorkflow({
    candidateId: candidate.id,
    interviewId: candidate.interviewId,
    roundId: round.id,
    evaluationData: {
      ...combined,
      behavior_data: payload.behavior_data
    }
  });

  const candidateAfterOutcome =
    workflowDecision?.candidate ??
    (await applyDefaultOutcome({
      candidateId: candidate.id,
      roundId: round.id,
      score: combined.round_score
    }));

  if (candidateAfterOutcome) {
    emitCandidateStatusUpdate(candidate.interviewId, {
      candidateId: candidate.id,
      email: candidate.email,
      status: candidateAfterOutcome.status,
      currentRoundOrder: candidateAfterOutcome.currentRoundOrder,
      statusReason: candidateAfterOutcome.statusReason
    });

    emitCandidateSession(candidate.id, {
      type: "round-complete",
      status: candidateAfterOutcome.status,
      currentRoundOrder: candidateAfterOutcome.currentRoundOrder
    });
  }

  return res.status(201).json({
    result: {
      ...result,
      evaluationData: {
        ...combined,
        behavior_data: payload.behavior_data,
        insights
      }
    },
    workflow: workflowDecision
  });
}

export async function listResults(req: import("express").Request, res: import("express").Response) {
  const interviewId = String(req.params.interviewId);
  const interview = await prisma.interview.findFirst({
    where: {
      id: interviewId,
      ...(req.user?.role === "ADMIN" ? {} : { createdBy: req.user?.id })
    }
  });

  if (!interview) {
    throw new AppError("Interview not found.", 404);
  }

  const results = await prisma.result.findMany({
    where: {
      round: {
        interviewId: String(interviewId)
      }
    },
    include: {
      candidate: {
        select: {
          id: true,
          email: true,
          status: true
        }
      },
      round: {
        select: {
          id: true,
          name: true,
          order: true
        }
      },
      violations: true
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  return res.json({
    results
  });
}

export async function getCandidateResults(req: import("express").Request, res: import("express").Response) {
  const candidate = await prisma.candidate.findFirst({
    where: {
      id: String(req.params.candidateId),
      deletedAt: null,
      ...(req.user?.role === "ADMIN" ? {} : { interview: { createdBy: req.user?.id } })
    }
  });

  if (!candidate) {
    throw new AppError("Candidate not found.", 404);
  }

  const results = await prisma.result.findMany({
    where: {
      candidateId: candidate.id
    },
    include: {
      round: true,
      violations: true
    },
    orderBy: {
      createdAt: "asc"
    }
  });

  return res.json({
    candidate,
    results
  });
}

export async function transcribeAnswerAudio(req: import("express").Request, res: import("express").Response) {
  if (!req.file) {
    throw new AppError("An audio file is required.", 400);
  }

  const transcript = await transcribeAudio({
    buffer: req.file.buffer,
    filename: req.file.originalname,
    language: typeof req.body.language === "string" ? req.body.language : undefined
  });

  return res.json({
    transcript
  });
}

export async function createFollowUpQuestion(req: import("express").Request, res: import("express").Response) {
  const payload = followUpSchema.parse(req.body);
  const followUp = await generateFollowUpQuestion({
    question: payload.question,
    answer: payload.answer,
    roundType: payload.round_type
  });

  return res.json({
    follow_up: followUp
  });
}
