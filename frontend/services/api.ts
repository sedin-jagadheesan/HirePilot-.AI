import axios from "axios";

export type HrUser = {
  id: string;
  email: string;
  role: "ADMIN" | "HR";
  createdAt: string;
};

export type InterviewQuestion = {
  id?: string;
  text: string;
  type: "TEXT" | "MULTIPLE_CHOICE" | "CODING" | "SQL" | "VOICE";
  correctAnswer?: string | null;
  aiGenerated?: boolean;
};

export type AiGeneratedQuestion = {
  question: string;
};

export type InterviewRound = {
  id?: string;
  name: string;
  type: "RESUME" | "DSA" | "CODING" | "SQL" | "TECHNICAL" | "HR" | "BEHAVIORAL";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  timeLimit: number;
  passingScore: number;
  order: number;
  questions: InterviewQuestion[];
};

export type InterviewRecord = {
  id: string;
  name: string;
  template: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  settings: Record<string, unknown>;
  createdAt: string;
  createdBy?: string;
  rounds?: InterviewRound[];
  candidates?: CandidateRecord[];
  workflowRules?: WorkflowRule[];
  _count?: {
    candidates: number;
    rounds: number;
  };
};

export type CandidateRecord = {
  id: string;
  email: string;
  status: string;
  currentRoundOrder: number;
  inviteStatus: "PENDING" | "SENT" | "FAILED";
  inviteError?: string | null;
  lastInvitedAt?: string | null;
  linkExpiresAt?: string | null;
  statusReason?: string | null;
  metadata?: Record<string, unknown>;
  interview?: {
    id: string;
    name: string;
  };
  results?: ResultRecord[];
  proctoringEvents?: ProctoringEvent[];
};

export type WorkflowRule = {
  id: string;
  interviewId: string;
  roundId?: string | null;
  conditionField: "ROUND_SCORE" | "COMMUNICATION_SCORE" | "BEHAVIOR_SCORE" | "ENGAGEMENT_SCORE" | "FINAL_SCORE";
  operator: "GT" | "GTE" | "LT" | "LTE" | "EQ";
  threshold: number;
  action: "PROGRESS" | "REJECT" | "SELECT" | "SHORTLIST";
  priority: number;
  createdAt: string;
};

export type ResultRecord = {
  id: string;
  candidateId: string;
  roundId: string;
  score: number;
  transcript: string;
  behaviorData: Record<string, unknown>;
  evaluationData: Record<string, unknown>;
  createdAt: string;
  round?: {
    id: string;
    name: string;
    order: number;
  };
  candidate?: {
    id: string;
    email: string;
    status: string;
  };
  violations?: ViolationRecord[];
};

export type ViolationRecord = {
  id: string;
  type: string;
  count: number;
  timestamp: string;
};

export type ProctoringEvent = {
  id: string;
  candidateId: string;
  eventType: string;
  severity: string;
  timestamp: string;
};

export type CandidateInterviewSession = {
  candidate: {
    id: string;
    email: string;
    status: string;
    current_round_order: number;
    consent_given_at?: string | null;
    status_reason?: string | null;
  };
  current_round: InterviewRound | null;
  interview: {
    id: string;
    name: string;
    template?: string;
    settings: Record<string, unknown>;
    rounds: InterviewRound[];
  };
  results: ResultRecord[];
  proctoring_events: ProctoringEvent[];
};

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json"
  }
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("hirepilot_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.data?.message) {
      error.message = error.response.data.message;
      if (error.response.data.errors && "fieldErrors" in error.response.data.errors) {
        const issues = Object.values(error.response.data.errors.fieldErrors as Record<string, string[]>).flat().join(", ");
        if (issues) error.message += ` (${issues})`;
      }
    }
    return Promise.reject(error);
  }
);

export const api = {
  auth: {
    async login(payload: { email: string; password: string }) {
      const { data } = await apiClient.post<{ token: string; user: HrUser }>("/auth/login", payload);
      return data;
    },
    async register(payload: { email: string; password: string; role?: "ADMIN" | "HR" }) {
      const { data } = await apiClient.post<{ token: string; user: HrUser }>("/auth/register", payload);
      return data;
    },
    async me() {
      const { data } = await apiClient.get<{ user: HrUser }>("/auth/me");
      return data.user;
    }
  },
  ai: {
    async generateQuestions(payload: {
      role: string;
      topics: string[];
      difficulty: "EASY" | "MEDIUM" | "HARD";
      count: number;
    }) {
      const { data } = await apiClient.post<{ success: boolean; questions: AiGeneratedQuestion[] }>("/ai/generate-questions", payload);
      return data.questions;
    }
  },
  interviews: {
    async list() {
      const { data } = await apiClient.get<{ interviews: InterviewRecord[] }>("/interview");
      return data.interviews;
    },
    async get(id: string) {
      const { data } = await apiClient.get<{ interview: InterviewRecord }>(`/interview/${id}`);
      return data.interview;
    },
    async create(payload: Record<string, unknown>) {
      const { data } = await apiClient.post<{ interview: InterviewRecord }>("/interview", payload);
      return data.interview;
    },
    async update(id: string, payload: Record<string, unknown>) {
      const { data } = await apiClient.put<{ interview: InterviewRecord }>(`/interview/${id}`, payload);
      return data.interview;
    },
    async generateQuestions(id: string, payload: Record<string, unknown>) {
      const { data } = await apiClient.post<{ questions: InterviewQuestion[] }>(`/interview/${id}/questions/generate`, payload);
      return data.questions;
    },
    async generateResumeQuestions(id: string, payload: FormData) {
      const { data } = await apiClient.post<{ resumeText: string; questions: InterviewQuestion[] }>(
        `/interview/${id}/questions/generate-resume`,
        payload,
        {
          headers: {
            "Content-Type": "multipart/form-data"
          }
        }
      );
      return data;
    }
  },
  candidates: {
    async list(interviewId?: string) {
      const { data } = await apiClient.get<{ candidates: CandidateRecord[] }>("/candidate", {
        params: interviewId ? { interviewId } : undefined
      });
      return data.candidates;
    },
    async verifyLink(token: string) {
      const { data } = await apiClient.post("/candidate/verify-link", { token });
      return data as {
        candidate_id: string;
        email: string;
        status: string;
        requires_otp: boolean;
        interview: CandidateInterviewSession["interview"];
      };
    },
    async verifyOtp(candidateId: string, otp: string) {
      const { data } = await apiClient.post("/candidate/verify-otp", {
        candidate_id: candidateId,
        otp
      });
      return data;
    },
    async saveConsent(payload: {
      candidate_id: string;
      cameraEnabled: boolean;
      microphoneEnabled: boolean;
      consentAccepted: true;
    }) {
      const { data } = await apiClient.post("/candidate/consent", payload);
      return data;
    },
    async startSession(candidateId: string) {
      const { data } = await apiClient.post("/candidate/session/start", {
        candidate_id: candidateId
      });
      return data as {
        candidate_id: string;
        status: string;
        current_round: InterviewRound | null;
        completed_rounds: number;
        interview: CandidateInterviewSession["interview"];
      };
    },
    async getSession(candidateId: string) {
      const { data } = await apiClient.get<CandidateInterviewSession>(`/candidate/session/${candidateId}`);
      return data;
    },
    async delete(candidateId: string) {
      const { data } = await apiClient.delete<{ success: boolean }>(`/candidate/${candidateId}`);
      return data;
    }
  },
  email: {
    async sendSingle(payload: { email: string; interview_id: string }) {
      const { data } = await apiClient.post("/email/send-single", payload);
      return data;
    },
    async sendBulk(payload: { emails: string[]; interview_id: string }) {
      const { data } = await apiClient.post<{ results: Array<Record<string, unknown>> }>("/email/send-bulk", payload);
      return data.results;
    }
  },
  results: {
    async submit(payload: Record<string, unknown>) {
      const { data } = await apiClient.post("/result/submit", payload);
      return data;
    },
    async transcribe(audio: Blob, filename = "answer.webm") {
      const formData = new FormData();
      formData.append("audio", audio, filename);
      const { data } = await apiClient.post<{ transcript: string }>("/result/transcribe", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
      return data.transcript;
    },
    async followUp(payload: { question: string; answer: string; round_type: string }) {
      const { data } = await apiClient.post<{ follow_up: string }>("/result/follow-up", payload);
      return data.follow_up;
    },
    async list(interviewId: string) {
      const { data } = await apiClient.get<{ results: ResultRecord[] }>(`/result/interview/${interviewId}`);
      return data.results;
    },
    async byCandidate(candidateId: string) {
      const { data } = await apiClient.get<{ candidate: CandidateRecord; results: ResultRecord[] }>(
        `/result/candidate/${candidateId}`
      );
      return data;
    }
  },
  workflows: {
    async list(interviewId: string) {
      const { data } = await apiClient.get<{ rules: WorkflowRule[] }>("/workflow", {
        params: { interviewId }
      });
      return data.rules;
    },
    async create(payload: Record<string, unknown>) {
      const { data } = await apiClient.post<{ rule: WorkflowRule }>("/workflow", payload);
      return data.rule;
    },
    async update(ruleId: string, payload: Record<string, unknown>) {
      const { data } = await apiClient.put<{ rule: WorkflowRule }>(`/workflow/${ruleId}`, payload);
      return data.rule;
    },
    async delete(ruleId: string) {
      const { data } = await apiClient.delete<{ success: boolean }>(`/workflow/${ruleId}`);
      return data;
    }
  },
  analytics: {
    async dashboard() {
      const { data } = await apiClient.get("/analytics/dashboard");
      return data;
    },
    async interview(interviewId: string) {
      const { data } = await apiClient.get(`/analytics/interview/${interviewId}`);
      return data;
    },
    async candidate(candidateId: string) {
      const { data } = await apiClient.get(`/analytics/candidate/${candidateId}`);
      return data;
    }
  },
  proctoring: {
    async logEvent(payload: { candidate_id: string; event_type: string; severity: "WARNING" | "CRITICAL" }) {
      const { data } = await apiClient.post("/proctoring/event", payload);
      return data;
    },
    async live(interviewId: string) {
      const { data } = await apiClient.get(`/proctoring/live/${interviewId}`);
      return data;
    }
  }
};

export default apiClient;
