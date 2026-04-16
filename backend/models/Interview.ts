import { Prisma } from "@prisma/client";
import { candidateSummarySelect } from "./Candidate";
import { roundSelect } from "./Round";

export const interviewSummarySelect = {
  id: true,
  name: true,
  template: true,
  status: true,
  createdAt: true,
  settings: true
} satisfies Prisma.InterviewSelect;

export const interviewDetailSelect = {
  ...interviewSummarySelect,
  createdBy: true,
  rounds: {
    orderBy: {
      order: "asc"
    },
    select: roundSelect
  },
  candidates: {
    orderBy: {
      createdAt: "desc"
    },
    select: candidateSummarySelect
  },
  workflowRules: {
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      interviewId: true,
      roundId: true,
      conditionField: true,
      operator: true,
      threshold: true,
      action: true,
      priority: true,
      createdAt: true
    }
  }
} satisfies Prisma.InterviewSelect;

export type InterviewSummary = Prisma.InterviewGetPayload<{
  select: typeof interviewSummarySelect;
}>;

export type InterviewDetail = Prisma.InterviewGetPayload<{
  select: typeof interviewDetailSelect;
}>;

