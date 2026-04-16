import { Prisma } from "@prisma/client";

export const roundSelect = {
  id: true,
  name: true,
  type: true,
  difficulty: true,
  timeLimit: true,
  passingScore: true,
  order: true,
  questions: {
    select: {
      id: true,
      text: true,
      type: true,
      correctAnswer: true,
      aiGenerated: true
    }
  }
} satisfies Prisma.RoundSelect;

export type RoundPayload = Prisma.RoundGetPayload<{
  select: typeof roundSelect;
}>;

