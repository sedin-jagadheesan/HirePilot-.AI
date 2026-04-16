import { Prisma } from "@prisma/client";

export const workflowRuleSelect = {
  id: true,
  interviewId: true,
  roundId: true,
  conditionField: true,
  operator: true,
  threshold: true,
  action: true,
  priority: true,
  createdAt: true
} satisfies Prisma.WorkflowRuleSelect;

export type WorkflowRulePayload = Prisma.WorkflowRuleGetPayload<{
  select: typeof workflowRuleSelect;
}>;

