import { CandidateStatus } from "@prisma/client";
import { prisma } from "../config/database";
import { AppError } from "../middleware/errorHandler";
import {
  assertBoundCandidateSession,
  startCandidateSession,
  validateAndConsumeInterviewLink,
  verifyCandidateOtp
} from "../services/linkGenerationService";
import { parseSessionBinding } from "../utils/helpers";
import { candidateSchemas, validateBody } from "../utils/validators";

function sanitizeQuestions(
  rounds: Array<{
    id: string;
    name: string;
    type: string;
    difficulty: string;
    timeLimit: number;
    passingScore: number;
    order: number;
    questions: Array<{ id: string; text: string; type: string }>;
  }>
) {
  return rounds.map((round) => ({
    id: round.id,
    name: round.name,
    type: round.type,
    difficulty: round.difficulty,
    timeLimit: round.timeLimit,
    passingScore: round.passingScore,
    order: round.order,
    questions: round.questions.map((question) => ({
      id: question.id,
      text: question.text,
      type: question.type
    }))
  }));
}

function buildCurrentRound(candidate: {
  currentRoundOrder: number;
  interview: {
    rounds: Array<{
      id: string;
      name: string;
      type: string;
      difficulty: string;
      timeLimit: number;
      passingScore: number;
      order: number;
      questions: Array<{ id: string; text: string; type: string }>;
    }>;
  };
}) {
  return sanitizeQuestions(candidate.interview.rounds).find((round) => round.order === candidate.currentRoundOrder) ?? null;
}

export async function listCandidates(req: import("express").Request, res: import("express").Response) {
  const interviewId = typeof req.query.interviewId === "string" ? req.query.interviewId : undefined;

  const candidates = await prisma.candidate.findMany({
    where: {
      deletedAt: null,
      ...(interviewId ? { interviewId } : {}),
      ...(req.user?.role === "ADMIN" ? {} : { interview: { createdBy: req.user?.id } })
    },
    include: {
      results: {
        include: {
          round: {
            select: {
              id: true,
              name: true,
              order: true
            }
          }
        }
      },
      proctoringEvents: {
        orderBy: {
          timestamp: "desc"
        },
        take: 10
      },
      interview: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  return res.json({
    candidates
  });
}

export async function verifyLink(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(candidateSchemas.verifyLink, req.body);
  const sessionBinding = parseSessionBinding({
    userAgent: req.get("user-agent"),
    ipAddress: req.ip
  });

  const candidate = await validateAndConsumeInterviewLink({
    token: payload.token,
    sessionBinding
  });

  return res.json({
    candidate_id: candidate.id,
    email: candidate.email,
    status: candidate.status,
    requires_otp: true,
    interview: {
      id: candidate.interview.id,
      name: candidate.interview.name,
      template: candidate.interview.template,
      settings: candidate.interview.settings,
      rounds: sanitizeQuestions(candidate.interview.rounds)
    }
  });
}

export async function verifyOtp(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(candidateSchemas.verifyOtp, req.body);
  const sessionBinding = parseSessionBinding({
    userAgent: req.get("user-agent"),
    ipAddress: req.ip
  });

  const candidate = await verifyCandidateOtp({
    candidateId: payload.candidate_id,
    otp: payload.otp,
    sessionBinding
  });

  return res.json({
    candidate_id: candidate.id,
    status: candidate.status,
    interview: {
      id: candidate.interview.id,
      name: candidate.interview.name,
      template: candidate.interview.template,
      settings: candidate.interview.settings,
      rounds: sanitizeQuestions(candidate.interview.rounds)
    }
  });
}

export async function saveConsent(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(candidateSchemas.consent, req.body);
  const sessionBinding = parseSessionBinding({
    userAgent: req.get("user-agent"),
    ipAddress: req.ip
  });

  const candidate = await assertBoundCandidateSession(payload.candidate_id, sessionBinding);

  await prisma.candidate.update({
    where: { id: candidate.id },
    data: {
      consentGivenAt: new Date(),
      metadata: {
        ...(candidate.metadata as Record<string, unknown>),
        consent: {
          cameraEnabled: payload.cameraEnabled,
          microphoneEnabled: payload.microphoneEnabled,
          consentAccepted: payload.consentAccepted,
          timestamp: new Date().toISOString()
        }
      }
    }
  });

  return res.json({
    success: true
  });
}

export async function createSession(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(candidateSchemas.startSession, req.body);
  const sessionBinding = parseSessionBinding({
    userAgent: req.get("user-agent"),
    ipAddress: req.ip
  });

  const candidate = await startCandidateSession({
    candidateId: payload.candidate_id,
    sessionBinding
  });

  return res.json({
    candidate_id: candidate.id,
    status: candidate.status,
    current_round: buildCurrentRound(candidate),
    completed_rounds: candidate.results.length,
    interview: {
      id: candidate.interview.id,
      name: candidate.interview.name,
      settings: candidate.interview.settings,
      rounds: sanitizeQuestions(candidate.interview.rounds)
    }
  });
}

export async function getSession(req: import("express").Request, res: import("express").Response) {
  const sessionBinding = parseSessionBinding({
    userAgent: req.get("user-agent"),
    ipAddress: req.ip
  });

  const candidate = (await assertBoundCandidateSession(String(req.params.candidateId), sessionBinding)) as any;

  return res.json({
    candidate: {
      id: candidate.id,
      email: candidate.email,
      status: candidate.status,
      current_round_order: candidate.currentRoundOrder,
      consent_given_at: candidate.consentGivenAt,
      status_reason: candidate.statusReason
    },
    current_round: buildCurrentRound(candidate),
    interview: {
      id: candidate.interview.id,
      name: candidate.interview.name,
      template: candidate.interview.template,
      settings: candidate.interview.settings,
      rounds: sanitizeQuestions(candidate.interview.rounds)
    },
    results: candidate.results,
    proctoring_events: candidate.proctoringEvents
  });
}

export async function deleteCandidate(req: import("express").Request, res: import("express").Response) {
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

  const redactedEmail = `deleted+${candidate.id}-${Date.now()}@redacted.local`;

  await prisma.candidate.update({
    where: { id: candidate.id },
    data: {
      deletedAt: new Date(),
      email: redactedEmail,
      status: CandidateStatus.REJECTED,
      statusReason: "Deleted at candidate request.",
      otpToken: null,
      linkToken: null,
      sessionBinding: null,
      metadata: {
        ...(candidate.metadata as Record<string, unknown>),
        gdprDeletedAt: new Date().toISOString()
      }
    }
  });

  return res.json({
    success: true
  });
}

