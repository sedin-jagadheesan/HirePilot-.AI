import { prisma } from "../config/database";
import { env } from "../config/environment";
import { sendInviteEmail } from "../services/emailService";
import { provisionCandidateAccess, updateInviteDeliveryStatus } from "../services/linkGenerationService";
import { emitInviteStatus } from "../socket";
import { sleep } from "../utils/helpers";
import { emailSchemas, validateBody } from "../utils/validators";

export async function sendSingleInvite(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(emailSchemas.sendSingle, req.body);

  const existingCandidate = await prisma.candidate.findFirst({
    where: {
      email: payload.email,
      interviewId: payload.interview_id,
      deletedAt: null
    }
  });

  const access = await provisionCandidateAccess({
    email: payload.email,
    interviewId: payload.interview_id
  });

  const sendResult = await sendInviteEmail({
    email: payload.email,
    interviewName: access.interview.name,
    interviewLink: access.interviewLink,
    otpCode: access.rawOtp,
    expiresAt: access.linkExpiresAt
  });

  await updateInviteDeliveryStatus({
    candidateId: access.candidate.id,
    success: sendResult.success,
    error: sendResult.error
  });

  emitInviteStatus(payload.interview_id, {
    candidateId: access.candidate.id,
    email: payload.email,
    status: sendResult.success ? "Sent" : "Failed",
    error: sendResult.error ?? null
  });

  return res.json({
    email: payload.email,
    candidate_id: access.candidate.id,
    generated_link: access.interviewLink,
    status: sendResult.success ? "Sent" : "Failed",
    error: sendResult.error,
    existing_candidate: Boolean(existingCandidate)
  });
}

export async function sendBulkInvites(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(emailSchemas.sendBulk, req.body);
  const seen = new Set<string>();
  const uniqueEmails: string[] = [];
  const results: Array<Record<string, unknown>> = [];

  for (const email of payload.emails) {
    if (seen.has(email)) {
      results.push({
        email,
        status: "Failed",
        error: "Duplicate email in bulk request."
      });
      continue;
    }
    seen.add(email);
    uniqueEmails.push(email);
  }

  for (let index = 0; index < uniqueEmails.length; index += 1) {
    const email = uniqueEmails[index];
    const access = await provisionCandidateAccess({
      email,
      interviewId: payload.interview_id
    });

    const sendResult = await sendInviteEmail({
      email,
      interviewName: access.interview.name,
      interviewLink: access.interviewLink,
      otpCode: access.rawOtp,
      expiresAt: access.linkExpiresAt
    });

    await updateInviteDeliveryStatus({
      candidateId: access.candidate.id,
      success: sendResult.success,
      error: sendResult.error
    });

    emitInviteStatus(payload.interview_id, {
      candidateId: access.candidate.id,
      email,
      status: sendResult.success ? "Sent" : "Failed",
      error: sendResult.error ?? null
    });

    results.push({
      email,
      candidate_id: access.candidate.id,
      generated_link: access.interviewLink,
      status: sendResult.success ? "Sent" : "Failed",
      error: sendResult.error ?? null
    });

    if (index < uniqueEmails.length - 1) {
      await sleep(env.BULK_EMAIL_DELAY_MS);
    }
  }

  return res.json({
    results
  });
}
