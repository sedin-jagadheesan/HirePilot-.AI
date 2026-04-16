import { CandidateStatus, ProctoringEventType, Severity } from "@prisma/client";
import { prisma } from "../config/database";
import { AppError } from "../middleware/errorHandler";
import { assertBoundCandidateSession } from "../services/linkGenerationService";
import { emitCandidateSession, emitCandidateStatusUpdate, emitProctoringEvent } from "../socket";
import { parseSessionBinding, toTitleCase } from "../utils/helpers";
import { proctoringSchemas, validateBody } from "../utils/validators";

export async function logProctoringEvent(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(proctoringSchemas.logEvent, req.body);
  const sessionBinding = parseSessionBinding({
    userAgent: req.get("user-agent"),
    ipAddress: req.ip
  });

  const candidate = await assertBoundCandidateSession(payload.candidate_id, sessionBinding);

  const event = await prisma.proctoringEvent.create({
    data: {
      candidateId: candidate.id,
      eventType: payload.event_type as ProctoringEventType,
      severity: payload.severity as Severity
    }
  });

  const sameTypeCount = await prisma.proctoringEvent.count({
    where: {
      candidateId: candidate.id,
      eventType: payload.event_type as ProctoringEventType
    }
  });

  let terminated = false;

  if (sameTypeCount >= 3) {
    terminated = true;
    await prisma.candidate.update({
      where: { id: candidate.id },
      data: {
        status: CandidateStatus.TERMINATED,
        statusReason: `${String(payload.event_type).toLowerCase()}_violation`
      }
    });

    emitCandidateStatusUpdate(candidate.interviewId, {
      candidateId: candidate.id,
      email: candidate.email,
      status: CandidateStatus.TERMINATED,
      reason: `${String(payload.event_type).toLowerCase()}_violation`
    });

    emitCandidateSession(candidate.id, {
      type: "terminated",
      reason: `${String(payload.event_type).toLowerCase()}_violation`
    });
  }

  emitProctoringEvent(candidate.interviewId, {
    id: event.id,
    candidateId: candidate.id,
    candidateEmail: candidate.email,
    eventType: event.eventType,
    severity: event.severity,
    count: sameTypeCount,
    terminated
  });

  return res.json({
    event,
    count: sameTypeCount,
    message:
      sameTypeCount >= 3
        ? "Interview terminated after repeated proctoring violations."
        : `${toTitleCase(String(payload.event_type))} warning ${sameTypeCount} recorded.`,
    terminated
  });
}

export async function getLiveMonitoring(req: import("express").Request, res: import("express").Response) {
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

  const candidates = await prisma.candidate.findMany({
    where: {
      interviewId,
      deletedAt: null
    },
    include: {
      proctoringEvents: {
        orderBy: {
          timestamp: "desc"
        },
        take: 20
      },
      results: {
        orderBy: {
          createdAt: "desc"
        },
        take: 1
      }
    },
    orderBy: {
      updatedAt: "desc"
    }
  });

  return res.json({
    candidates
  });
}

