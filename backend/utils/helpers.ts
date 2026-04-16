import crypto from "crypto";
import { env } from "../config/environment";

export function hashValue(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function generateSecureToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function generateOtp(length = 6) {
  const max = 10 ** length;
  return crypto.randomInt(0, max).toString().padStart(length, "0");
}

export function buildInterviewLink(token: string) {
  const baseUrl = env.PLATFORM_BASE_URL.replace(/\/$/, "");
  return `${baseUrl}/candidate/interview?token=${encodeURIComponent(token)}`;
}

export function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

export function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function sleep(durationMs: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}

export function calculateAverage(values: number[]) {
  if (values.length === 0) {
    return 0;
  }
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export function parseSessionBinding(input: {
  userAgent?: string | null;
  ipAddress?: string | null;
}) {
  return hashValue(`${input.userAgent ?? "unknown"}::${input.ipAddress ?? "unknown"}`);
}

export function sanitizeText(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function countFillerWords(transcript: string) {
  const matches = transcript.match(/\b(um|uh|like|you know|basically|actually)\b/gi);
  return matches?.length ?? 0;
}

export function toTitleCase(value: string) {
  return value
    .toLowerCase()
    .split(/[_\s-]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

