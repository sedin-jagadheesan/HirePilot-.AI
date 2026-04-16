import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import { Difficulty, QuestionType, RoundType } from "@prisma/client";
import { generateInterviewQuestions } from "./aiService";

export async function extractResumeText(file: Express.Multer.File) {
  const mimeType = file.mimetype;

  if (mimeType.includes("pdf")) {
    const parsed = await pdfParse(file.buffer);
    return parsed.text;
  }

  if (mimeType.includes("word") || mimeType.includes("officedocument") || file.originalname.endsWith(".docx")) {
    const parsed = await mammoth.extractRawText({
      buffer: file.buffer
    });
    return parsed.value;
  }

  return file.buffer.toString("utf8");
}

export async function buildQuestionSetFromCriteria(input: {
  role: string;
  skills: string[];
  topics: string[];
  difficulty: Difficulty;
  count: number;
  type: RoundType;
  resumeText?: string;
}) {
  const generated = await generateInterviewQuestions(input);

  return generated.map((question) => ({
    text: String(question.text),
    type: (question.type as QuestionType) ?? QuestionType.TEXT,
    correctAnswer: String(question.correct_answer ?? ""),
    aiGenerated: Boolean(question.ai_generated)
  }));
}
