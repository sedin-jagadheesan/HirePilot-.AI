import { Prisma } from "@prisma/client";

export const resultSelect = {
  id: true,
  candidateId: true,
  roundId: true,
  score: true,
  transcript: true,
  behaviorData: true,
  evaluationData: true,
  createdAt: true,
  round: {
    select: {
      id: true,
      name: true,
      order: true,
      type: true
    }
  },
  violations: {
    select: {
      id: true,
      type: true,
      count: true,
      timestamp: true
    }
  }
} satisfies Prisma.ResultSelect;

export type ResultPayload = Prisma.ResultGetPayload<{
  select: typeof resultSelect;
}>;

