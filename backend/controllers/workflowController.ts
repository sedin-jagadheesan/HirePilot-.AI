import { prisma } from "../config/database";
import { AppError } from "../middleware/errorHandler";
import { workflowSchemas, validateBody } from "../utils/validators";

export async function listWorkflowRules(req: import("express").Request, res: import("express").Response) {
  const interviewId = String(req.query.interviewId ?? "");
  if (!interviewId) {
    throw new AppError("interviewId is required.", 400);
  }

  const interview = await prisma.interview.findFirst({
    where: {
      id: interviewId,
      ...(req.user?.role === "ADMIN" ? {} : { createdBy: req.user?.id })
    }
  });

  if (!interview) {
    throw new AppError("Interview not found.", 404);
  }

  const rules = await prisma.workflowRule.findMany({
    where: {
      interviewId
    },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }]
  });

  return res.json({
    rules
  });
}

export async function createWorkflowRule(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(workflowSchemas.create, req.body);
  const interview = await prisma.interview.findFirst({
    where: {
      id: payload.interview_id,
      ...(req.user?.role === "ADMIN" ? {} : { createdBy: req.user?.id })
    }
  });

  if (!interview) {
    throw new AppError("Interview not found.", 404);
  }

  if (payload.round_id) {
    const round = await prisma.round.findFirst({
      where: {
        id: payload.round_id,
        interviewId: payload.interview_id
      }
    });

    if (!round) {
      throw new AppError("Round not found for the provided interview.", 404);
    }
  }

  const rule = await prisma.workflowRule.create({
    data: {
      interviewId: payload.interview_id,
      roundId: payload.round_id ?? null,
      conditionField: payload.condition_field,
      operator: payload.operator,
      threshold: payload.threshold,
      action: payload.action,
      priority: payload.priority
    }
  });

  return res.status(201).json({
    rule
  });
}

export async function updateWorkflowRule(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(workflowSchemas.update, req.body);
  const rule = await prisma.workflowRule.findUnique({
    where: { id: String(req.params.ruleId) },
    include: {
      interview: true
    }
  }) as any;

  if (!rule || (req.user?.role !== "ADMIN" && rule.interview.createdBy !== req.user?.id)) {
    throw new AppError("Workflow rule not found.", 404);
  }

  const updated = await prisma.workflowRule.update({
    where: { id: rule.id },
    data: {
      conditionField: payload.condition_field,
      operator: payload.operator,
      threshold: payload.threshold,
      action: payload.action,
      priority: payload.priority
    }
  });

  return res.json({
    rule: updated
  });
}

export async function deleteWorkflowRule(req: import("express").Request, res: import("express").Response) {
  const rule = await prisma.workflowRule.findUnique({
    where: { id: String(req.params.ruleId) },
    include: {
      interview: true
    }
  }) as any;

  if (!rule || (req.user?.role !== "ADMIN" && rule.interview.createdBy !== req.user?.id)) {
    throw new AppError("Workflow rule not found.", 404);
  }

  await prisma.workflowRule.delete({
    where: { id: rule.id }
  });

  return res.json({
    success: true
  });
}

