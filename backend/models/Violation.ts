import { Prisma } from "@prisma/client";

export const violationSelect = {
  id: true,
  type: true,
  count: true,
  timestamp: true,
  resultId: true
} satisfies Prisma.ViolationSelect;

export type ViolationPayload = Prisma.ViolationGetPayload<{
  select: typeof violationSelect;
}>;

