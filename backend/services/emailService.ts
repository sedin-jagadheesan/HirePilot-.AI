import { createSmtpTransport, configureSendGrid, emailProvider } from "../config/email";
import { env } from "../config/environment";
import { logger } from "../utils/logger";

export type EmailSendResult = {
  success: boolean;
  provider: "smtp" | "sendgrid";
  messageId?: string;
  error?: string;
};

type EmailContent = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

let smtpTransport = emailProvider === "smtp" ? createSmtpTransport() : null;
const sendGridClient = emailProvider === "sendgrid" ? configureSendGrid() : null;

async function sendWithSmtp(content: EmailContent): Promise<EmailSendResult> {
  if (!smtpTransport) {
    smtpTransport = createSmtpTransport();
  }

  try {
    const result = await smtpTransport.sendMail({
      from: env.EMAIL_FROM,
      to: content.to,
      subject: content.subject,
      text: content.text,
      html: content.html
    });

    return {
      success: true,
      provider: "smtp",
      messageId: result.messageId
    };
  } catch (error) {
    return {
      success: false,
      provider: "smtp",
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function sendWithSendGrid(content: EmailContent): Promise<EmailSendResult> {
  if (!sendGridClient) {
    return {
      success: false,
      provider: "sendgrid",
      error: "SendGrid is not configured."
    };
  }

  try {
    const [response] = await sendGridClient.send({
      from: env.EMAIL_FROM,
      to: content.to,
      subject: content.subject,
      text: content.text,
      html: content.html
    });

    return {
      success: true,
      provider: "sendgrid",
      messageId: response.headers["x-message-id"] as string | undefined
    };
  } catch (error) {
    return {
      success: false,
      provider: "sendgrid",
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

export async function sendEmail(content: EmailContent) {
  const result = emailProvider === "sendgrid" ? await sendWithSendGrid(content) : await sendWithSmtp(content);

  if (!result.success) {
    logger.warn(`Email delivery failed for ${content.to}: ${result.error}`);
  }

  return result;
}

export async function sendInviteEmail(input: {
  email: string;
  interviewName: string;
  interviewLink: string;
  otpCode: string;
  expiresAt: Date;
}) {
  const subject = `${env.PLATFORM_NAME}: your interview link for ${input.interviewName}`;
  const expiryText = input.expiresAt.toUTCString();
  const text = [
    `You have been invited to complete "${input.interviewName}" on ${env.PLATFORM_NAME}.`,
    `Interview link: ${input.interviewLink}`,
    `One-time verification code: ${input.otpCode}`,
    `This secure link expires on ${expiryText}.`,
    "Do not forward this email. The link is bound to a single verified session."
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; background: #f8fafc; padding: 32px;">
      <div style="max-width: 640px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; box-shadow: 0 10px 35px rgba(15, 23, 42, 0.08);">
        <p style="font-size: 14px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.08em;">${env.PLATFORM_NAME}</p>
        <h1 style="margin: 0 0 16px; font-size: 26px; color: #0f172a;">Your interview is ready</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.7;">
          You have been invited to complete <strong>${input.interviewName}</strong>. Use the secure button below, then confirm your one-time verification code.
        </p>
        <div style="margin: 24px 0;">
          <a href="${input.interviewLink}" style="display: inline-block; padding: 14px 22px; background: #0284c7; color: white; text-decoration: none; border-radius: 999px; font-weight: 700;">Start interview</a>
        </div>
        <div style="padding: 16px; background: #eff6ff; border-radius: 12px; margin-bottom: 20px;">
          <p style="margin: 0 0 8px; font-size: 14px; color: #0f172a;">Verification code</p>
          <p style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: 0.25em; color: #0f172a;">${input.otpCode}</p>
        </div>
        <ul style="padding-left: 18px; color: #475569; line-height: 1.8;">
          <li>This link expires on <strong>${expiryText}</strong>.</li>
          <li>The link is single-use and bound to the first verified session.</li>
          <li>No video or image data is stored by the platform.</li>
        </ul>
      </div>
    </div>
  `;

  return sendEmail({
    to: input.email,
    subject,
    text,
    html
  });
}

export async function sendDecisionEmail(input: {
  email: string;
  interviewName: string;
  status: "SELECTED" | "REJECTED" | "SHORTLISTED" | "COMPLETED";
  message: string;
}) {
  return sendEmail({
    to: input.email,
    subject: `${env.PLATFORM_NAME}: update for ${input.interviewName}`,
    text: input.message,
    html: `
      <div style="font-family: Arial, sans-serif; background: #f8fafc; padding: 32px;">
        <div style="max-width: 640px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px;">
          <p style="font-size: 14px; color: #0284c7; text-transform: uppercase; letter-spacing: 0.08em;">${env.PLATFORM_NAME}</p>
          <h1 style="font-size: 26px; color: #0f172a;">Interview status: ${input.status}</h1>
          <p style="font-size: 16px; line-height: 1.7; color: #334155;">${input.message}</p>
        </div>
      </div>
    `
  });
}

export async function sendHrNotification(input: {
  email: string;
  subject: string;
  message: string;
}) {
  return sendEmail({
    to: input.email,
    subject: input.subject,
    text: input.message,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 24px;">
        <h2 style="color: #0f172a;">${input.subject}</h2>
        <p style="line-height: 1.7; color: #334155;">${input.message}</p>
      </div>
    `
  });
}
