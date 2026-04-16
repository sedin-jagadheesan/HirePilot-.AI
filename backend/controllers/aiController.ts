import type { Request, Response } from "express";
import { generateHrInterviewQuestions } from "../services/aiService";
import { logger } from "../utils/logger";
import { aiSchemas, validateBody } from "../utils/validators";

export async function generateQuestions(req: Request, res: Response) {
  const payload = validateBody(aiSchemas.generateQuestions, req.body);

  logger.info(
    `AI question generation requested by ${req.user?.id ?? "unknown"} for role "${payload.role}" with ${payload.topics.length} topics, difficulty ${payload.difficulty}, count ${payload.count}.`
  );

  const questions = await generateHrInterviewQuestions(payload);

  logger.info(
    `AI question generation completed for role "${payload.role}" with ${questions.length} questions returned.`
  );

  return res.json({
    success: true,
    questions
  });
}
