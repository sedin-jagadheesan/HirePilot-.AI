CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'HR');
CREATE TYPE "InterviewStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');
CREATE TYPE "RoundType" AS ENUM ('RESUME', 'DSA', 'CODING', 'SQL', 'TECHNICAL', 'HR', 'BEHAVIORAL');
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');
CREATE TYPE "QuestionType" AS ENUM ('TEXT', 'MULTIPLE_CHOICE', 'CODING', 'SQL', 'VOICE');
CREATE TYPE "CandidateStatus" AS ENUM ('INVITED', 'OTP_PENDING', 'VERIFIED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'SELECTED', 'TERMINATED');
CREATE TYPE "InviteStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');
CREATE TYPE "ViolationType" AS ENUM ('TAB_SWITCH', 'FACE_NOT_VISIBLE', 'MULTIPLE_FACES', 'WINDOW_BLUR', 'TIMEOUT', 'LOW_SCORE');
CREATE TYPE "ProctoringEventType" AS ENUM ('TAB_SWITCH', 'FACE_NOT_VISIBLE', 'MULTIPLE_FACES', 'WINDOW_BLUR');
CREATE TYPE "Severity" AS ENUM ('WARNING', 'CRITICAL');
CREATE TYPE "WorkflowConditionField" AS ENUM ('ROUND_SCORE', 'COMMUNICATION_SCORE', 'BEHAVIOR_SCORE', 'ENGAGEMENT_SCORE', 'FINAL_SCORE');
CREATE TYPE "WorkflowOperator" AS ENUM ('GT', 'GTE', 'LT', 'LTE', 'EQ');
CREATE TYPE "WorkflowAction" AS ENUM ('PROGRESS', 'REJECT', 'SELECT', 'SHORTLIST');

CREATE TABLE "Users" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "role" "UserRole" NOT NULL DEFAULT 'HR',
  "hashed_password" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Interviews" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "created_by" TEXT NOT NULL,
  "template" TEXT NOT NULL,
  "status" "InterviewStatus" NOT NULL DEFAULT 'DRAFT',
  "settings" JSONB NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Interviews_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Rounds" (
  "id" TEXT PRIMARY KEY,
  "interview_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" "RoundType" NOT NULL,
  "difficulty" "Difficulty" NOT NULL,
  "time_limit" INTEGER NOT NULL,
  "passing_score" INTEGER NOT NULL,
  "order" INTEGER NOT NULL,
  CONSTRAINT "Rounds_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "Interviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Rounds_interview_id_order_key" ON "Rounds"("interview_id", "order");

CREATE TABLE "Questions" (
  "id" TEXT PRIMARY KEY,
  "round_id" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "type" "QuestionType" NOT NULL,
  "correct_answer" TEXT,
  "ai_generated" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "Questions_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "Rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Candidates" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL,
  "interview_id" TEXT NOT NULL,
  "status" "CandidateStatus" NOT NULL DEFAULT 'INVITED',
  "otp_token" TEXT,
  "otp_expires_at" TIMESTAMP(3),
  "otp_verified_at" TIMESTAMP(3),
  "link_token" TEXT UNIQUE,
  "link_expires_at" TIMESTAMP(3),
  "link_consumed_at" TIMESTAMP(3),
  "session_binding" TEXT,
  "current_round_order" INTEGER NOT NULL DEFAULT 1,
  "invite_status" "InviteStatus" NOT NULL DEFAULT 'PENDING',
  "invite_error" TEXT,
  "last_invited_at" TIMESTAMP(3),
  "consent_given_at" TIMESTAMP(3),
  "status_reason" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "Candidates_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "Interviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Candidates_email_interview_id_key" ON "Candidates"("email", "interview_id");

CREATE TABLE "Results" (
  "id" TEXT PRIMARY KEY,
  "candidate_id" TEXT NOT NULL,
  "round_id" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "transcript" TEXT NOT NULL,
  "behavior_data" JSONB NOT NULL,
  "evaluation_data" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Results_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "Candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Results_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "Rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Results_candidate_id_round_id_key" ON "Results"("candidate_id", "round_id");

CREATE TABLE "Violations" (
  "id" TEXT PRIMARY KEY,
  "result_id" TEXT NOT NULL,
  "type" "ViolationType" NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 1,
  "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Violations_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "Results"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "ProctoringEvents" (
  "id" TEXT PRIMARY KEY,
  "candidate_id" TEXT NOT NULL,
  "event_type" "ProctoringEventType" NOT NULL,
  "severity" "Severity" NOT NULL,
  "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProctoringEvents_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "Candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "WorkflowRules" (
  "id" TEXT PRIMARY KEY,
  "interview_id" TEXT NOT NULL,
  "round_id" TEXT,
  "condition_field" "WorkflowConditionField" NOT NULL,
  "operator" "WorkflowOperator" NOT NULL,
  "threshold" DOUBLE PRECISION NOT NULL,
  "action" "WorkflowAction" NOT NULL,
  "priority" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkflowRules_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "Interviews"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "WorkflowRules_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "Rounds"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

