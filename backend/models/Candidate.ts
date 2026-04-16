import { Prisma } from "@prisma/client";

export const candidateSummarySelect = {
  id: true,
  email: true,
  status: true,
  currentRoundOrder: true,
  inviteStatus: true,
  inviteError: true,
  lastInvitedAt: true,
  linkExpiresAt: true,
  statusReason: true,
  createdAt: true,
  metadata: true
} satisfies Prisma.CandidateSelect;

export const candidateDetailSelect = {
  ...candidateSummarySelect,
  interviewId: true,
  consentGivenAt: true,
  updatedAt: true
} satisfies Prisma.CandidateSelect;

export type CandidateSummary = Prisma.CandidateGetPayload<{
  select: typeof candidateSummarySelect;
}>;

export type CandidateDetail = Prisma.CandidateGetPayload<{
  select: typeof candidateDetailSelect;
}>;

