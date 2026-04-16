import { Prisma } from "@prisma/client";

export const questionSelect = {
  id: true,
  text: true,
  type: true,
  correctAnswer: true,
  aiGenerated: true
} satisfies Prisma.QuestionSelect;

export type QuestionPayload = Prisma.QuestionGetPayload<{
  select: typeof questionSelect;
}>;

