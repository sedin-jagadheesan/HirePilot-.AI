import { CandidateStatus, WorkflowAction, WorkflowConditionField, WorkflowOperator } from "@prisma/client";
import { prisma } from "../config/database";
import { calculateAverage } from "../utils/helpers";
import { notifyCandidateDecision, notifyHrCandidateCompleted } from "./notificationService";

function compare(operator: WorkflowOperator, left: number, right: number) {
  switch (operator) {
    case WorkflowOperator.GT:
      return left > right;
    case WorkflowOperator.GTE:
      return left >= right;
    case WorkflowOperator.LT:
      return left < right;
    case WorkflowOperator.LTE:
      return left <= right;
    case WorkflowOperator.EQ:
      return left === right;
    default:
      return false;
  }
}

export async function evaluateWorkflow(input: {
  candidateId: string;
  interviewId: string;
  roundId: string;
  evaluationData: Record<string, unknown>;
}) {
  const [candidate, interview, rules, rounds, results] = await Promise.all([
    prisma.candidate.findUnique({
      where: { id: input.candidateId }
    }),
    prisma.interview.findUnique({
      where: { id: input.interviewId },
      include: {
        creator: true
      }
    }),
    prisma.workflowRule.findMany({
      where: {
        interviewId: input.interviewId,
        OR: [{ roundId: input.roundId }, { roundId: null }]
      },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }]
    }),
    prisma.round.findMany({
      where: { interviewId: input.interviewId },
      orderBy: { order: "asc" }
    }),
    prisma.result.findMany({
      where: { candidateId: input.candidateId }
    })
  ]);

  if (!candidate || !interview) {
    return null;
  }

  const currentRound = rounds.find((round) => round.id === input.roundId);
  const latestRoundScore = Number(input.evaluationData.round_score ?? 0);
  const finalScore = calculateAverage(results.map((result) => result.score));
  const engagementScore = Number(
    ((input.evaluationData.behavior_data as Record<string, unknown> | undefined)?.engagement_score as number | undefined) ?? 0
  );

  const valuesByField: Record<WorkflowConditionField, number> = {
    [WorkflowConditionField.ROUND_SCORE]: latestRoundScore,
    [WorkflowConditionField.COMMUNICATION_SCORE]: Number(input.evaluationData.communication_score ?? 0),
    [WorkflowConditionField.BEHAVIOR_SCORE]: Number(input.evaluationData.behavior_score ?? input.evaluationData.behavioral_score ?? 0),
    [WorkflowConditionField.ENGAGEMENT_SCORE]: engagementScore,
    [WorkflowConditionField.FINAL_SCORE]: finalScore
  };

  const matchedRule = rules.find((rule) => compare(rule.operator, valuesByField[rule.conditionField], rule.threshold));

  if (!matchedRule) {
    return null;
  }

  let status: CandidateStatus = candidate.status;
  let currentRoundOrder = candidate.currentRoundOrder;
  let statusReason: string | null = candidate.statusReason;

  if (matchedRule.action === WorkflowAction.PROGRESS) {
    const nextRound = rounds.find((round) => round.order === (currentRound?.order ?? candidate.currentRoundOrder) + 1);

    if (nextRound) {
      currentRoundOrder = nextRound.order;
      status = CandidateStatus.IN_PROGRESS;
      statusReason = `Automatically progressed after meeting ${matchedRule.conditionField} threshold.`;
    } else {
      status = CandidateStatus.COMPLETED;
      statusReason = "All interview rounds completed.";
    }
  }

  if (matchedRule.action === WorkflowAction.REJECT) {
    status = CandidateStatus.REJECTED;
    statusReason = `Rejected automatically after failing ${matchedRule.conditionField} threshold.`;
  }

  if (matchedRule.action === WorkflowAction.SELECT || matchedRule.action === WorkflowAction.SHORTLIST) {
    status = CandidateStatus.SELECTED;
    statusReason =
      matchedRule.action === WorkflowAction.SHORTLIST
        ? "Shortlisted automatically by workflow."
        : "Selected automatically by workflow.";
  }

  const updatedCandidate = await prisma.candidate.update({
    where: { id: candidate.id },
    data: {
      status,
      currentRoundOrder,
      statusReason,
      metadata: {
        ...(candidate.metadata as Record<string, unknown>),
        lastWorkflowDecision: {
          action: matchedRule.action,
          ruleId: matchedRule.id,
          evaluatedAt: new Date().toISOString(),
          value: valuesByField[matchedRule.conditionField]
        }
      }
    }
  });

  if (([CandidateStatus.SELECTED, CandidateStatus.REJECTED, CandidateStatus.COMPLETED] as string[]).includes(status)) {
    await notifyCandidateDecision({
      email: candidate.email,
      interviewName: interview.name,
      status,
      score: finalScore || latestRoundScore
    });
  }

  if (status === CandidateStatus.COMPLETED && interview.creator?.email) {
    await notifyHrCandidateCompleted({
      email: interview.creator.email,
      candidateEmail: candidate.email,
      interviewName: interview.name,
      score: finalScore || latestRoundScore
    });
  }

  return {
    candidate: updatedCandidate,
    matchedRule
  };
}
