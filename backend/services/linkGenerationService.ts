import { CandidateStatus, InviteStatus } from "@prisma/client";
import { prisma } from "../config/database";
import { env } from "../config/environment";
import { AppError } from "../middleware/errorHandler";
import {
  addHours,
  addMinutes,
  buildInterviewLink,
  generateOtp,
  generateSecureToken,
  hashValue
} from "../utils/helpers";

export async function provisionCandidateAccess(input: { email: string; interviewId: string }) {
  const interview = await prisma.interview.findUnique({
    where: { id: input.interviewId },
    select: {
      id: true,
      name: true
    }
  });

  if (!interview) {
    throw new AppError("The selected interview could not be found.", 404);
  }

  const rawToken = generateSecureToken();
  const rawOtp = generateOtp();
  const now = new Date();
  const linkExpiresAt = addHours(now, env.INVITE_LINK_EXPIRY_HOURS);
  const otpExpiresAt = addMinutes(now, env.OTP_TTL_MINUTES);

  const candidate = await prisma.candidate.upsert({
    where: {
      email_interviewId: {
        email: input.email,
        interviewId: input.interviewId
      }
    },
    update: {
      status: CandidateStatus.INVITED,
      linkToken: hashValue(rawToken),
      linkExpiresAt,
      linkConsumedAt: null,
      otpToken: hashValue(rawOtp),
      otpExpiresAt,
      otpVerifiedAt: null,
      sessionBinding: null,
      inviteStatus: InviteStatus.PENDING,
      inviteError: null,
      lastInvitedAt: now,
      statusReason: null
    },
    create: {
      email: input.email,
      interviewId: input.interviewId,
      status: CandidateStatus.INVITED,
      linkToken: hashValue(rawToken),
      linkExpiresAt,
      otpToken: hashValue(rawOtp),
      otpExpiresAt,
      inviteStatus: InviteStatus.PENDING,
      lastInvitedAt: now
    }
  });

  return {
    candidate,
    interview,
    interviewLink: buildInterviewLink(rawToken),
    rawOtp,
    linkExpiresAt
  };
}

export async function updateInviteDeliveryStatus(input: {
  candidateId: string;
  success: boolean;
  error?: string;
}) {
  return prisma.candidate.update({
    where: { id: input.candidateId },
    data: {
      inviteStatus: input.success ? InviteStatus.SENT : InviteStatus.FAILED,
      inviteError: input.error ?? null
    }
  });
}

export async function validateAndConsumeInterviewLink(input: {
  token: string;
  sessionBinding: string;
}) {
  const candidate = await prisma.candidate.findFirst({
    where: {
      linkToken: hashValue(input.token),
      deletedAt: null
    },
    include: {
      interview: {
        include: {
          rounds: {
            include: {
              questions: true
            },
            orderBy: {
              order: "asc"
            }
          }
        }
      }
    }
  });

  if (!candidate) {
    throw new AppError("This interview link is invalid.", 404);
  }

  if (!candidate.linkExpiresAt || candidate.linkExpiresAt < new Date()) {
    throw new AppError("This interview link has expired.", 410);
  }

  if (candidate.linkConsumedAt && candidate.sessionBinding !== input.sessionBinding) {
    throw new AppError("This interview link has already been used in another session.", 409);
  }

  if (!candidate.linkConsumedAt) {
    return prisma.candidate.update({
      where: { id: candidate.id },
      data: {
        linkConsumedAt: new Date(),
        sessionBinding: input.sessionBinding,
        status: CandidateStatus.OTP_PENDING
      },
      include: {
        interview: {
          include: {
            rounds: {
              include: {
                questions: true
              },
              orderBy: {
                order: "asc"
              }
            }
          }
        }
      }
    });
  }

  return candidate;
}

export async function verifyCandidateOtp(input: {
  candidateId: string;
  otp: string;
  sessionBinding: string;
}) {
  const candidate = await prisma.candidate.findUnique({
    where: { id: input.candidateId },
    include: {
      interview: {
        include: {
          rounds: {
            include: {
              questions: true
            },
            orderBy: {
              order: "asc"
            }
          }
        }
      }
    }
  });

  if (!candidate) {
    throw new AppError("Candidate session could not be found.", 404);
  }

  if (candidate.sessionBinding && candidate.sessionBinding !== input.sessionBinding) {
    throw new AppError("This session is no longer valid for the provided link.", 409);
  }

  if (!candidate.otpToken || !candidate.otpExpiresAt || candidate.otpExpiresAt < new Date()) {
    throw new AppError("The one-time code has expired. Please request a new interview link.", 410);
  }

  if (candidate.otpVerifiedAt) {
    return candidate;
  }

  if (candidate.otpToken !== hashValue(input.otp)) {
    throw new AppError("The one-time code is incorrect.", 401);
  }

  return prisma.candidate.update({
    where: { id: input.candidateId },
    data: {
      otpVerifiedAt: new Date(),
      status: CandidateStatus.VERIFIED,
      sessionBinding: input.sessionBinding
    },
    include: {
      interview: {
        include: {
          rounds: {
            include: {
              questions: true
            },
            orderBy: {
              order: "asc"
            }
          }
        }
      }
    }
  });
}

export async function startCandidateSession(input: {
  candidateId: string;
  sessionBinding: string;
}) {
  const candidate = await prisma.candidate.findUnique({
    where: { id: input.candidateId },
    include: {
      interview: {
        include: {
          rounds: {
            include: {
              questions: true
            },
            orderBy: {
              order: "asc"
            }
          }
        }
      },
      results: true
    }
  });

  if (!candidate) {
    throw new AppError("Candidate session could not be found.", 404);
  }

  if (!candidate.otpVerifiedAt) {
    throw new AppError("OTP verification must be completed before the interview can start.", 403);
  }

  if (candidate.sessionBinding !== input.sessionBinding) {
    throw new AppError("This interview session is bound to a different device or browser.", 409);
  }

  return prisma.candidate.update({
    where: { id: candidate.id },
    data: {
      status: CandidateStatus.IN_PROGRESS
    },
    include: {
      interview: {
        include: {
          rounds: {
            include: {
              questions: true
            },
            orderBy: {
              order: "asc"
            }
          }
        }
      },
      results: true
    }
  });
}

export async function assertBoundCandidateSession(candidateId: string, sessionBinding: string) {
  const candidate = await prisma.candidate.findUnique({
    where: { id: candidateId },
    include: {
      interview: {
        include: {
          rounds: {
            include: {
              questions: true
            },
            orderBy: {
              order: "asc"
            }
          }
        }
      },
      results: {
        include: {
          round: true,
          violations: true
        }
      },
      proctoringEvents: {
        orderBy: {
          timestamp: "desc"
        }
      }
    }
  });

  if (!candidate) {
    throw new AppError("Candidate session could not be found.", 404);
  }

  if (candidate.sessionBinding !== sessionBinding) {
    throw new AppError("The session binding does not match this candidate access link.", 409);
  }

  return candidate;
}

