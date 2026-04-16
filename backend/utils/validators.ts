import {
  CandidateStatus,
  Difficulty,
  InterviewStatus,
  ProctoringEventType,
  QuestionType,
  RoundType,
  UserRole,
  WorkflowAction,
  WorkflowConditionField,
  WorkflowOperator
} from "@prisma/client";
import { z } from "zod";

const emailSchema = z.string().email().transform((value) => value.trim().toLowerCase());
const cuidSchema = z.string().min(20).max(40);

export const authSchemas = {
  register: z.object({
    email: emailSchema,
    password: z.string().min(10).max(128),
    role: z.nativeEnum(UserRole).optional().default(UserRole.HR)
  }),
  login: z.object({
    email: emailSchema,
    password: z.string().min(1)
  })
};

export const behaviorMetricsSchema = z.object({
  eye_contact_score: z.number().min(0).max(100),
  face_presence_score: z.number().min(0).max(100),
  stability_score: z.number().min(0).max(100),
  engagement_score: z.number().min(0).max(100),
  communication_score: z.number().min(0).max(100),
  presence_percentage: z.number().min(0).max(100).optional(),
  eye_contact_percentage: z.number().min(0).max(100).optional(),
  filler_word_count: z.number().int().min(0).optional()
});

export const roundQuestionSchema = z.object({
  text: z.string().min(3).max(5000),
  type: z.nativeEnum(QuestionType),
  correct_answer: z.string().max(5000).optional().nullable(),
  ai_generated: z.boolean().default(false)
});

export const roundSchema = z.object({
  id: cuidSchema.optional(),
  name: z.string().min(2).max(120),
  type: z.nativeEnum(RoundType),
  difficulty: z.nativeEnum(Difficulty),
  time_limit: z.number().int().min(5).max(240),
  passing_score: z.number().int().min(0).max(100),
  order: z.number().int().min(1).max(100),
  questions: z.array(roundQuestionSchema).default([])
});

export const interviewSchemas = {
  create: z.object({
    name: z.string().min(3).max(120),
    template: z.string().min(2).max(120),
    status: z.nativeEnum(InterviewStatus).optional().default(InterviewStatus.DRAFT),
    settings: z
      .object({
        voiceAnswers: z.boolean().default(true),
        cameraOptional: z.boolean().default(false),
        proctoringEnabled: z.boolean().default(true),
        welcomeMessage: z.string().max(1500).default("Welcome to your AI interview.")
      })
      .passthrough(),
    rounds: z.array(roundSchema).min(1)
  }),
  update: z.object({
    name: z.string().min(3).max(120).optional(),
    template: z.string().min(2).max(120).optional(),
    status: z.nativeEnum(InterviewStatus).optional(),
    settings: z.record(z.any()).optional(),
    rounds: z.array(roundSchema).optional()
  }),
  generateQuestions: z.object({
    role: z.string().min(2).max(120),
    skills: z.array(z.string().min(1).max(120)).min(1),
    topics: z.array(z.string().min(1).max(120)).min(1),
    difficulty: z.nativeEnum(Difficulty),
    count: z.number().int().min(1).max(20),
    type: z.nativeEnum(RoundType),
    resumeText: z.string().max(30000).optional()
  })
};

export const aiSchemas = {
  generateQuestions: z.object({
    role: z.string().trim().min(2).max(120),
    topics: z.array(z.string().trim().min(1).max(120)).min(1),
    difficulty: z.nativeEnum(Difficulty).default(Difficulty.MEDIUM),
    count: z.number().int().min(1).max(20)
  })
};

export const emailSchemas = {
  sendSingle: z.object({
    email: emailSchema,
    interview_id: cuidSchema
  }),
  sendBulk: z.object({
    emails: z.array(emailSchema).min(1).max(500),
    interview_id: cuidSchema
  })
};

export const candidateSchemas = {
  verifyLink: z.object({
    token: z.string().min(20)
  }),
  verifyOtp: z.object({
    candidate_id: cuidSchema,
    otp: z.string().regex(/^\d{6}$/)
  }),
  startSession: z.object({
    candidate_id: cuidSchema
  }),
  consent: z.object({
    candidate_id: cuidSchema,
    cameraEnabled: z.boolean().default(false),
    microphoneEnabled: z.boolean().default(true),
    consentAccepted: z.literal(true)
  }),
  updateStatus: z.object({
    status: z.nativeEnum(CandidateStatus),
    statusReason: z.string().max(500).optional()
  })
};

export const resultSchemas = {
  submit: z.object({
    candidate_id: cuidSchema,
    round_id: cuidSchema,
    transcript: z.string().min(1).max(50000),
    behavior_data: behaviorMetricsSchema,
    answer_payload: z.array(
      z.object({
        question_id: cuidSchema.optional(),
        answer: z.string().min(1).max(10000)
      })
    ),
    response_seconds: z.number().int().min(0).max(7200).optional()
  })
};

export const workflowSchemas = {
  create: z.object({
    interview_id: cuidSchema,
    round_id: cuidSchema.optional().nullable(),
    condition_field: z.nativeEnum(WorkflowConditionField),
    operator: z.nativeEnum(WorkflowOperator),
    threshold: z.number().min(0).max(100),
    action: z.nativeEnum(WorkflowAction),
    priority: z.number().int().min(0).max(100).default(0)
  }),
  update: z.object({
    condition_field: z.nativeEnum(WorkflowConditionField).optional(),
    operator: z.nativeEnum(WorkflowOperator).optional(),
    threshold: z.number().min(0).max(100).optional(),
    action: z.nativeEnum(WorkflowAction).optional(),
    priority: z.number().int().min(0).max(100).optional()
  })
};

export const proctoringSchemas = {
  logEvent: z.object({
    candidate_id: cuidSchema,
    event_type: z.nativeEnum(ProctoringEventType),
    severity: z.enum(["WARNING", "CRITICAL"])
  })
};

export const analyticsSchemas = {
  interviewIdParam: z.object({
    interviewId: cuidSchema
  })
};

export function validateBody<T extends z.ZodTypeAny>(schema: T, input: unknown) {
  return schema.parse(input);
}
