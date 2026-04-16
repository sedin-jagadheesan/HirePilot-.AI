import { CandidateStatus } from "@prisma/client";
import { sendDecisionEmail, sendHrNotification } from "./emailService";

export async function notifyCandidateDecision(input: {
  email: string;
  interviewName: string;
  status: CandidateStatus;
  score?: number;
}) {
  if (!([CandidateStatus.SELECTED, CandidateStatus.REJECTED, CandidateStatus.COMPLETED] as string[]).includes(input.status)) {
    return null;
  }

  const statusLabel =
    input.status === CandidateStatus.SELECTED
      ? "SELECTED"
      : input.status === CandidateStatus.REJECTED
        ? "REJECTED"
        : "COMPLETED";

  const message =
    input.status === CandidateStatus.SELECTED
      ? `Congratulations. You have progressed successfully in ${input.interviewName}. Final evaluated score: ${input.score ?? "N/A"}.`
      : input.status === CandidateStatus.REJECTED
        ? `Thank you for completing ${input.interviewName}. Based on the completed evaluation, your application will not proceed further at this stage.`
        : `Your interview for ${input.interviewName} has been completed successfully. Final evaluated score: ${input.score ?? "N/A"}.`;

  return sendDecisionEmail({
    email: input.email,
    interviewName: input.interviewName,
    status: statusLabel,
    message
  });
}

export async function notifyHrCandidateCompleted(input: {
  email: string;
  candidateEmail: string;
  interviewName: string;
  score: number;
}) {
  return sendHrNotification({
    email: input.email,
    subject: `Candidate completed interview: ${input.candidateEmail}`,
    message: `${input.candidateEmail} completed ${input.interviewName} with an overall score of ${input.score}.`
  });
}

