import Papa from "papaparse";
import { InterviewRound } from "@/services/api";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string) {
  return emailPattern.test(value.trim().toLowerCase());
}

export function dedupeEmails(emails: string[]) {
  return Array.from(new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean)));
}

export function parseEmailInput(raw: string) {
  return dedupeEmails(
    raw
      .split(/[\n,;]+/)
      .map((value) => value.trim())
      .filter(Boolean)
  );
}

export function parseCsvFile(file: File) {
  return new Promise<string[]>((resolve, reject) => {
    Papa.parse(file, {
      complete(results) {
        const emails = dedupeEmails(
          results.data
            .flat()
            .map((value) => String(value ?? "").trim())
            .filter(Boolean)
        );
        resolve(emails);
      },
      error(error) {
        reject(error);
      }
    });
  });
}

export function splitValidInvalidEmails(emails: string[]) {
  return emails.reduce(
    (accumulator, email) => {
      if (isValidEmail(email)) {
        accumulator.valid.push(email);
      } else {
        accumulator.invalid.push(email);
      }
      return accumulator;
    },
    { valid: [] as string[], invalid: [] as string[] }
  );
}

export function createTemplateRounds(template: string): InterviewRound[] {
  const templates: Record<string, InterviewRound[]> = {
    "Software Engineer Flow": [
      { name: "Resume Screen", type: "RESUME", difficulty: "EASY", timeLimit: 20, passingScore: 55, order: 1, questions: [] },
      { name: "DSA Fundamentals", type: "DSA", difficulty: "MEDIUM", timeLimit: 35, passingScore: 65, order: 2, questions: [] },
      { name: "Coding Exercise", type: "CODING", difficulty: "MEDIUM", timeLimit: 45, passingScore: 70, order: 3, questions: [] },
      { name: "Technical Deep Dive", type: "TECHNICAL", difficulty: "HARD", timeLimit: 30, passingScore: 72, order: 4, questions: [] },
      { name: "HR Conversation", type: "HR", difficulty: "EASY", timeLimit: 20, passingScore: 60, order: 5, questions: [] }
    ],
    "Data Analyst Flow": [
      { name: "Resume Review", type: "RESUME", difficulty: "EASY", timeLimit: 20, passingScore: 55, order: 1, questions: [] },
      { name: "SQL Round", type: "SQL", difficulty: "MEDIUM", timeLimit: 30, passingScore: 65, order: 2, questions: [] },
      { name: "Case Analysis", type: "TECHNICAL", difficulty: "MEDIUM", timeLimit: 35, passingScore: 70, order: 3, questions: [] },
      { name: "Stakeholder Communication", type: "BEHAVIORAL", difficulty: "MEDIUM", timeLimit: 20, passingScore: 60, order: 4, questions: [] }
    ],
    "Fresher Hiring": [
      { name: "Aptitude & Resume", type: "RESUME", difficulty: "EASY", timeLimit: 20, passingScore: 50, order: 1, questions: [] },
      { name: "Problem Solving", type: "DSA", difficulty: "EASY", timeLimit: 30, passingScore: 55, order: 2, questions: [] },
      { name: "Behavior & Motivation", type: "BEHAVIORAL", difficulty: "EASY", timeLimit: 20, passingScore: 60, order: 3, questions: [] }
    ],
    "Product-Based Hiring": [
      { name: "Resume Mapping", type: "RESUME", difficulty: "EASY", timeLimit: 15, passingScore: 55, order: 1, questions: [] },
      { name: "System Thinking", type: "TECHNICAL", difficulty: "HARD", timeLimit: 40, passingScore: 70, order: 2, questions: [] },
      { name: "Coding Round", type: "CODING", difficulty: "HARD", timeLimit: 45, passingScore: 75, order: 3, questions: [] },
      { name: "Culture & Ownership", type: "HR", difficulty: "MEDIUM", timeLimit: 20, passingScore: 65, order: 4, questions: [] }
    ],
    "Resume-Based Interview": [
      { name: "Resume Deep Dive", type: "RESUME", difficulty: "MEDIUM", timeLimit: 25, passingScore: 60, order: 1, questions: [] },
      { name: "Project Walkthrough", type: "TECHNICAL", difficulty: "MEDIUM", timeLimit: 30, passingScore: 65, order: 2, questions: [] },
      { name: "Behavior Review", type: "BEHAVIORAL", difficulty: "MEDIUM", timeLimit: 20, passingScore: 60, order: 3, questions: [] }
    ]
  };

  return (templates[template] ?? [
    { name: "Custom Round", type: "TECHNICAL", difficulty: "MEDIUM", timeLimit: 30, passingScore: 60, order: 1, questions: [] }
  ]).map((round) => ({ ...round }));
}

