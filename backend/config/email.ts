import nodemailer from "nodemailer";
import sgMail from "@sendgrid/mail";
import { env } from "./environment";

export const emailProvider = env.EMAIL_PROVIDER;

export function createSmtpTransport() {
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS
          }
        : undefined
  });
}

export function configureSendGrid() {
  if (env.SENDGRID_API_KEY) {
    sgMail.setApiKey(env.SENDGRID_API_KEY);
  }
  return sgMail;
}

