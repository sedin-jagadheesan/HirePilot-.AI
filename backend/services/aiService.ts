import { createReadStream } from "fs";
import fs from "fs/promises";
import os from "os";
import path from "path";
import OpenAI from "openai";
import { Difficulty, RoundType } from "@prisma/client";
import { env } from "../config/environment";
import { AppError } from "../middleware/errorHandler";
import { logger } from "../utils/logger";

const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY
});

const evaluationSchema = {
  name: "round_evaluation",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: [
      "round_score",
      "communication_score",
      "technical_score",
      "problem_solving_score",
      "behavioral_score",
      "strengths",
      "improvements",
      "recommendation",
      "feedback_summary"
    ],
    properties: {
      round_score: { type: "integer", minimum: 0, maximum: 100 },
      communication_score: { type: "integer", minimum: 0, maximum: 100 },
      technical_score: { type: "integer", minimum: 0, maximum: 100 },
      problem_solving_score: { type: "integer", minimum: 0, maximum: 100 },
      behavioral_score: { type: "integer", minimum: 0, maximum: 100 },
      strengths: {
        type: "array",
        items: { type: "string" },
        minItems: 3,
        maxItems: 5
      },
      improvements: {
        type: "array",
        items: { type: "string" },
        minItems: 3,
        maxItems: 5
      },
      recommendation: {
        type: "string",
        enum: ["Select", "Reject", "Review"]
      },
      feedback_summary: { type: "string" }
    }
  }
} as const;

const questionSchema = {
  name: "generated_questions",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["questions"],
    properties: {
      questions: {
        type: "array",
        minItems: 1,
        maxItems: 20,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["text", "type", "correct_answer", "ai_generated"],
          properties: {
            text: { type: "string" },
            type: { type: "string", enum: ["TEXT", "MULTIPLE_CHOICE", "CODING", "SQL", "VOICE"] },
            correct_answer: { type: "string" },
            ai_generated: { type: "boolean" }
          }
        }
      }
    }
  }
} as const;

function stripJsonCodeFence(value: string) {
  return value.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
}

function normalizeQuestionDrafts(value: unknown) {
  const items = Array.isArray(value)
    ? value
    : value && typeof value === "object" && Array.isArray((value as { questions?: unknown[] }).questions)
      ? (value as { questions: unknown[] }).questions
      : [];

  return items
    .map((item) => {
      if (typeof item === "string") {
        return { question: item.trim() };
      }

      if (item && typeof item === "object" && typeof (item as { question?: unknown }).question === "string") {
        return { question: String((item as { question: string }).question).trim() };
      }

      return null;
    })
    .filter((item): item is { question: string } => Boolean(item?.question));
}

function fallbackQuestionsFromText(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^[\s*-]*q?\d+[:.)-]?\s*/i, "")
        .replace(/^[-*]\s*/, "")
        .replace(/^[\"\[]+|[\",\]]+$/g, "")
        .trim()
    )
    .filter(Boolean)
    .map((question) => ({ question }));
}

function parseQuestionDrafts(rawText: string) {
  const cleaned = stripJsonCodeFence(rawText);

  try {
    const parsed = JSON.parse(cleaned);
    const normalized = normalizeQuestionDrafts(parsed);

    if (normalized.length > 0) {
      return normalized;
    }
  } catch (error) {
    logger.warn(
      `Unable to parse AI-generated questions as JSON. Falling back to line parsing. ${error instanceof Error ? error.message : String(error)}`
    );
  }

  const fallback = fallbackQuestionsFromText(cleaned);
  if (fallback.length > 0) {
    return fallback;
  }

  return cleaned ? [{ question: cleaned }] : [];
}

type EvaluationInput = {
  interviewName: string;
  roundName: string;
  roundType: RoundType;
  transcript: string;
  answerPayload: Array<{ answer: string }>;
  behaviorData: Record<string, number>;
  responseSeconds?: number;
};

export async function generateStructuredEvaluation(input: EvaluationInput) {
  const response = await openai.responses.create({
    model: env.OPENAI_EVALUATION_MODEL,
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text:
              "You are an enterprise hiring evaluator. Return only JSON that matches the schema. Score the candidate based on technical accuracy, completeness, communication clarity, response structure, filler word impact, and provided behavioral metrics."
          }
        ]
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: JSON.stringify(
              {
                interview: input.interviewName,
                round: input.roundName,
                round_type: input.roundType,
                transcript: input.transcript,
                answers: input.answerPayload,
                behavior_metrics: input.behaviorData,
                response_seconds: input.responseSeconds ?? null
              },
              null,
              2
            )
          }
        ]
      }
    ],
    text: {
      format: {
        type: "json_schema",
        ...evaluationSchema
      }
    }
  });

  if (!response.output_text) {
    throw new AppError("The AI evaluation service returned an empty response.", 502);
  }

  return JSON.parse(response.output_text) as {
    round_score: number;
    communication_score: number;
    technical_score: number;
    problem_solving_score: number;
    behavioral_score: number;
    strengths: string[];
    improvements: string[];
    recommendation: "Select" | "Reject" | "Review";
    feedback_summary: string;
  };
}

export async function generateInterviewQuestions(input: {
  role: string;
  skills: string[];
  topics: string[];
  difficulty: Difficulty;
  count: number;
  type: RoundType;
  resumeText?: string;
}) {
  const response = await openai.responses.create({
    model: env.OPENAI_QUESTION_MODEL,
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text:
              "You generate production-ready interview questions for HR teams. Return only JSON. Keep questions concise, unambiguous, and aligned to the requested round type and difficulty."
          }
        ]
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: JSON.stringify(input, null, 2)
          }
        ]
      }
    ],
    text: {
      format: {
        type: "json_schema",
        ...questionSchema
      }
    }
  });

  if (!response.output_text) {
    throw new AppError("The AI question generator returned an empty response.", 502);
  }

  return (JSON.parse(response.output_text) as { questions: Array<Record<string, string | boolean>> }).questions;
}

export async function generateHrInterviewQuestions(input: {
  role: string;
  topics: string[];
  difficulty: Difficulty;
  count: number;
}) {
  const prompt = `
Generate ${input.count} interview questions for a ${input.role}.
Topics: ${input.topics.join(", ")}
Difficulty: ${input.difficulty}

Return ONLY valid JSON in this format:
[
  { "question": "..." },
  { "question": "..." }
]
  `.trim();

  try {
    const response = await openai.chat.completions.create({
      model: env.OPENAI_QUESTION_MODEL,
      messages: [
        {
          role: "system",
          content: "You are an expert interviewer. Generate concise, role-specific interview questions and return JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7
    });

    const text = response.choices[0]?.message?.content?.trim();
    if (!text) {
      throw new AppError("The AI question generator returned an empty response.", 502);
    }

    const questions = parseQuestionDrafts(text).slice(0, input.count);
    if (questions.length === 0) {
      throw new AppError("The AI question generator returned no usable questions.", 502);
    }

    return questions;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logger.error(
      `OpenAI question generation failed for role "${input.role}": ${error instanceof Error ? error.message : String(error)}`
    );

    throw new AppError("Failed to generate interview questions from OpenAI.", 502);
  }
}

export async function generateFollowUpQuestion(input: {
  question: string;
  answer: string;
  roundType: RoundType;
}) {
  const response = await openai.responses.create({
    model: env.OPENAI_QUESTION_MODEL,
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text:
              "You are a helpful AI interviewer. Generate one concise follow-up question that clarifies depth, technical reasoning, or examples. Return only the follow-up question as plain text."
          }
        ]
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: JSON.stringify(input, null, 2)
          }
        ]
      }
    ]
  });

  if (!response.output_text) {
    throw new AppError("The AI follow-up service returned an empty response.", 502);
  }

  return response.output_text.trim();
}

export async function transcribeAudio(input: {
  buffer: Buffer;
  filename: string;
  language?: string;
}) {
  const tempPath = path.join(os.tmpdir(), `${Date.now()}-${input.filename}`);

  try {
    await fs.writeFile(tempPath, input.buffer);
    const transcription = await openai.audio.transcriptions.create({
      file: createReadStream(tempPath),
      model: env.OPENAI_TRANSCRIPTION_MODEL,
      language: input.language,
      response_format: "json"
    });

    return transcription.text;
  } catch (error) {
    throw new AppError(
      `Unable to transcribe the uploaded audio: ${error instanceof Error ? error.message : String(error)}`,
      502
    );
  } finally {
    await fs.unlink(tempPath).catch(() => undefined);
  }
}
