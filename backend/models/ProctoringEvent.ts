import { Prisma } from "@prisma/client";

export const proctoringEventSelect = {
  id: true,
  candidateId: true,
  eventType: true,
  severity: true,
  timestamp: true
} satisfies Prisma.ProctoringEventSelect;

export type ProctoringEventPayload = Prisma.ProctoringEventGetPayload<{
  select: typeof proctoringEventSelect;
}>;

