import { Difficulty, QuestionType, RoundType } from "@prisma/client";
import { prisma } from "../config/database";
import { interviewDetailSelect } from "../models/Interview";
import { AppError } from "../middleware/errorHandler";
import { buildQuestionSetFromCriteria, extractResumeText } from "../services/questionGenerationService";
import { interviewSchemas, validateBody } from "../utils/validators";

function mapRoundPayload(round: {
  name: string;
  type: RoundType;
  difficulty: Difficulty;
  time_limit: number;
  passing_score: number;
  order: number;
  questions: Array<{
    text: string;
    type: QuestionType;
    correct_answer?: string | null;
    ai_generated?: boolean;
  }>;
}) {
  return {
    name: round.name,
    type: round.type,
    difficulty: round.difficulty,
    timeLimit: round.time_limit,
    passingScore: round.passing_score,
    order: round.order,
    questions: {
      create: round.questions.map((question) => ({
        text: question.text,
        type: question.type,
        correctAnswer: question.correct_answer ?? null,
        aiGenerated: question.ai_generated ?? false
      }))
    }
  };
}

export async function listInterviews(req: import("express").Request, res: import("express").Response) {
  const interviews = await prisma.interview.findMany({
    where: req.user?.role === "ADMIN" ? undefined : { createdBy: req.user?.id },
    include: {
      _count: {
        select: {
          candidates: true,
          rounds: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  return res.json({
    interviews
  });
}

export async function getInterview(req: import("express").Request, res: import("express").Response) {
  const interview = await prisma.interview.findFirst({
    where: {
      id: String(req.params.id),
      ...(req.user?.role === "ADMIN" ? {} : { createdBy: req.user?.id })
    },
    select: interviewDetailSelect
  });

  if (!interview) {
    throw new AppError("Interview not found.", 404);
  }

  return res.json({
    interview
  });
}

export async function createInterview(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(interviewSchemas.create, req.body);

  const interview = await prisma.interview.create({
    data: {
      name: payload.name,
      template: payload.template,
      status: payload.status,
      settings: payload.settings,
      createdBy: req.user!.id,
      rounds: {
        create: payload.rounds.map(mapRoundPayload)
      }
    },
    select: interviewDetailSelect
  });

  return res.status(201).json({
    interview
  });
}

export async function updateInterview(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(interviewSchemas.update, req.body);

  const interview = await prisma.interview.findFirst({
    where: {
      id: String(req.params.id),
      ...(req.user?.role === "ADMIN" ? {} : { createdBy: req.user?.id })
    },
    include: {
      rounds: true
    }
  });

  if (!interview) {
    throw new AppError("Interview not found.", 404);
  }

  const activeResults = await prisma.result.count({
    where: {
      round: {
        interviewId: interview.id
      }
    }
  });

  if (payload.rounds && activeResults > 0) {
    throw new AppError(
      "Rounds cannot be replaced after candidates have started generating interview results. Create a new interview instead.",
      409
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.interview.update({
      where: { id: interview.id },
      data: {
        name: payload.name,
        template: payload.template,
        status: payload.status,
        settings: payload.settings
      }
    });

    if (payload.rounds) {
      await tx.question.deleteMany({
        where: {
          round: {
            interviewId: interview.id
          }
        }
      });

      await tx.round.deleteMany({
        where: {
          interviewId: interview.id
        }
      });

      await tx.round.createMany({
        data: (payload.rounds as any[]).map((round: any) => ({
          interviewId: interview.id,
          name: round.name,
          type: round.type,
          difficulty: round.difficulty,
          timeLimit: round.time_limit,
          passingScore: round.passing_score,
          order: round.order
        }))
      });

      const createdRounds = await tx.round.findMany({
        where: {
          interviewId: interview.id
        }
      });

      for (const round of (payload.rounds as any[])) {
        const persistedRound = createdRounds.find((created) => created.order === round.order);
        if (!persistedRound) {
          continue;
        }

        if (round.questions.length > 0) {
          await tx.question.createMany({
            data: (round.questions as any[]).map((question: any) => ({
              roundId: persistedRound.id,
              text: question.text,
              type: question.type,
              correctAnswer: question.correct_answer ?? null,
              aiGenerated: question.ai_generated ?? false
            }))
          });
        }
      }
    }
  });

  const refreshed = await prisma.interview.findUnique({
    where: { id: interview.id },
    select: interviewDetailSelect
  });

  return res.json({
    interview: refreshed
  });
}

export async function generateQuestions(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(interviewSchemas.generateQuestions, req.body);
  const questions = await buildQuestionSetFromCriteria(payload);

  return res.json({
    questions
  });
}

export async function generateResumeQuestions(req: import("express").Request, res: import("express").Response) {
  if (!req.file) {
    throw new AppError("A resume file is required.", 400);
  }

  const resumeText = await extractResumeText(req.file);
  const payload = validateBody(interviewSchemas.generateQuestions, {
    role: String(req.body.role ?? ""),
    skills: String(req.body.skills ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    topics: String(req.body.topics ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    difficulty: req.body.difficulty,
    count: Number(req.body.count ?? 5),
    type: req.body.type,
    resumeText
  });

  const questions = await buildQuestionSetFromCriteria(payload);

  return res.json({
    resumeText,
    questions
  });
}

