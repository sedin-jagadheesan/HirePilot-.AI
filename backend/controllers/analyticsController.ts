import { CandidateStatus, InterviewStatus } from "@prisma/client";
import { prisma } from "../config/database";
import { AppError } from "../middleware/errorHandler";
import { deriveInsights } from "../services/insightsService";

function toNumber(value: unknown) {
  return typeof value === "number" ? value : 0;
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function extractScores(result: {
  score: number;
  behaviorData: unknown;
  evaluationData: unknown;
}) {
  const behaviorData = (result.behaviorData as Record<string, unknown>) ?? {};
  const evaluationData = (result.evaluationData as Record<string, unknown>) ?? {};

  return {
    round_score: result.score,
    communication_score: toNumber(evaluationData.communication_score ?? behaviorData.communication_score),
    behavior_score: toNumber(evaluationData.behavior_score ?? evaluationData.behavioral_score),
    engagement_score: toNumber(
      (evaluationData.behavior_data as Record<string, unknown> | undefined)?.engagement_score ?? behaviorData.engagement_score
    ),
    insights: deriveInsights({
      eye_contact_score: toNumber(behaviorData.eye_contact_score),
      face_presence_score: toNumber(behaviorData.face_presence_score),
      stability_score: toNumber(behaviorData.stability_score),
      engagement_score: toNumber(behaviorData.engagement_score),
      communication_score: toNumber(behaviorData.communication_score),
      filler_word_count: toNumber(evaluationData.filler_word_count ?? behaviorData.filler_word_count)
    })
  };
}

export async function getDashboardOverview(req: import("express").Request, res: import("express").Response) {
  const interviewFilter = req.user?.role === "ADMIN" ? {} : { createdBy: req.user?.id };

  const [interviews, totalCandidates, terminatedCount, completedCount, activeInterviews, recentCandidates] = await Promise.all([
    prisma.interview.findMany({
      where: interviewFilter,
      select: {
        id: true
      }
    }),
    prisma.candidate.count({
      where: {
        deletedAt: null,
        ...(req.user?.role === "ADMIN" ? {} : { interview: { createdBy: req.user?.id } })
      }
    }),
    prisma.candidate.count({
      where: {
        deletedAt: null,
        status: CandidateStatus.TERMINATED,
        ...(req.user?.role === "ADMIN" ? {} : { interview: { createdBy: req.user?.id } })
      }
    }),
    prisma.candidate.count({
      where: {
        deletedAt: null,
        status: {
          in: [CandidateStatus.COMPLETED, CandidateStatus.SELECTED]
        },
        ...(req.user?.role === "ADMIN" ? {} : { interview: { createdBy: req.user?.id } })
      }
    }),
    prisma.interview.count({
      where: {
        ...interviewFilter,
        status: InterviewStatus.ACTIVE
      }
    }),
    prisma.candidate.findMany({
      where: {
        deletedAt: null,
        ...(req.user?.role === "ADMIN" ? {} : { interview: { createdBy: req.user?.id } })
      },
      include: {
        interview: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        updatedAt: "desc"
      },
      take: 8
    })
  ]);

  const interviewIds = interviews.map((interview) => interview.id);
  const allCandidates = await prisma.candidate.findMany({
    where: {
      interviewId: {
        in: interviewIds.length > 0 ? interviewIds : ["__none__"]
      },
      deletedAt: null
    }
  });

  const conversionFunnel = {
    invited: allCandidates.length,
    started: allCandidates.filter((candidate) =>
      ([
        CandidateStatus.OTP_PENDING,
        CandidateStatus.VERIFIED,
        CandidateStatus.IN_PROGRESS,
        CandidateStatus.COMPLETED,
        CandidateStatus.REJECTED,
        CandidateStatus.SELECTED,
        CandidateStatus.TERMINATED
      ] as CandidateStatus[]).includes(candidate.status)
    ).length,
    completed: allCandidates.filter((candidate) =>
      ([CandidateStatus.COMPLETED, CandidateStatus.REJECTED, CandidateStatus.SELECTED] as CandidateStatus[]).includes(candidate.status)
    ).length,
    selected: allCandidates.filter((candidate) => candidate.status === CandidateStatus.SELECTED).length
  };

  return res.json({
    metrics: {
      totalCandidates,
      activeInterviews,
      completed: completedCount,
      terminated: terminatedCount
    },
    conversionFunnel,
    recentActivity: recentCandidates
  });
}

export async function getInterviewAnalytics(req: import("express").Request, res: import("express").Response) {
  const interviewId = String(req.params.interviewId);
  const interview = await prisma.interview.findFirst({
    where: {
      id: interviewId,
      ...(req.user?.role === "ADMIN" ? {} : { createdBy: req.user?.id })
    },
    include: {
      rounds: {
        orderBy: {
          order: "asc"
        }
      }
    }
  });

  if (!interview) {
    throw new AppError("Interview not found.", 404);
  }

  const [candidates, results, proctoringEvents] = await Promise.all([
    prisma.candidate.findMany({
      where: {
        interviewId: String(interviewId),
        deletedAt: null
      }
    }),
    prisma.result.findMany({
      where: {
        round: {
          interviewId
        }
      },
      include: {
        candidate: true,
        round: true
      },
      orderBy: {
        createdAt: "asc"
      }
    }),
    prisma.proctoringEvent.findMany({
      where: {
        candidate: {
          interviewId: String(interviewId)
        }
      }
    })
  ]) as [any, any, any];

  const conversionFunnel = {
    invited: (candidates as any[]).length,
    started: (candidates as any[]).filter((candidate: any) =>
      ([
        CandidateStatus.OTP_PENDING,
        CandidateStatus.VERIFIED,
        CandidateStatus.IN_PROGRESS,
        CandidateStatus.COMPLETED,
        CandidateStatus.REJECTED,
        CandidateStatus.SELECTED,
        CandidateStatus.TERMINATED
      ] as CandidateStatus[]).includes(candidate.status)
    ).length,
    completed: (candidates as any[]).filter((candidate: any) =>
      ([CandidateStatus.COMPLETED, CandidateStatus.REJECTED, CandidateStatus.SELECTED] as CandidateStatus[]).includes(candidate.status)
    ).length,
    selected: (candidates as any[]).filter((candidate: any) => candidate.status === CandidateStatus.SELECTED).length
  };

  const roundScoreBreakdown = (interview as any).rounds.map((round: any) => {
    const roundResults = (results as any[]).filter((result: any) => result.roundId === round.id);
    return {
      roundId: round.id,
      roundName: round.name,
      averageScore: average(roundResults.map((result: any) => result.score)),
      candidatesCompleted: roundResults.length
    };
  });

  const performanceTimeline = (results as any[]).map((result: any) => ({
    timestamp: result.createdAt,
    label: `${result.round.name}`,
    candidateEmail: result.candidate.email,
    score: result.score
  }));

  const passFailDistribution = {
    pass: (candidates as any[]).filter((candidate: any) =>
      ([CandidateStatus.COMPLETED, CandidateStatus.SELECTED] as CandidateStatus[]).includes(candidate.status)
    ).length,
    fail: (candidates as any[]).filter((candidate: any) => candidate.status === CandidateStatus.REJECTED).length,
    terminated: (candidates as any[]).filter((candidate: any) => candidate.status === CandidateStatus.TERMINATED).length
  };

  const dropOffRate = (interview as any).rounds.map((round: any) => {
    const completed = (results as any[]).filter((result: any) => result.roundId === round.id).length;
    return {
      roundId: round.id,
      roundName: round.name,
      dropOffCount: Math.max((candidates as any[]).length - completed, 0),
      completed
    };
  });

  const terminationBreakdownMap = new Map<string, number>();
  for (const candidate of (candidates as any[]).filter((item: any) => item.status === CandidateStatus.TERMINATED)) {
    const key = candidate.statusReason ?? "terminated";
    terminationBreakdownMap.set(key, (terminationBreakdownMap.get(key) ?? 0) + 1);
  }
  for (const event of proctoringEvents) {
    const key = String(event.eventType).toLowerCase();
    terminationBreakdownMap.set(key, (terminationBreakdownMap.get(key) ?? 0) + 0);
  }

  const candidateMetrics = (candidates as any[]).map((candidate: any) => {
    const candidateResults = (results as any[]).filter((result: any) => result.candidateId === candidate.id);
    const scoreCards = candidateResults.map(extractScores);

    return {
      candidateId: candidate.id,
      email: candidate.email,
      status: candidate.status,
      overallScore: average(scoreCards.map((item: any) => item.round_score)),
      communicationScore: average(scoreCards.map((item: any) => item.communication_score)),
      behaviorScore: average(scoreCards.map((item: any) => item.behavior_score)),
      engagementScore: average(scoreCards.map((item: any) => item.engagement_score)),
      insights: scoreCards.flatMap((item: any) => item.insights).slice(0, 5)
    };
  });

  return res.json({
    interview: {
      id: interview.id,
      name: interview.name
    },
    conversionFunnel,
    roundScoreBreakdown,
    performanceTimeline,
    passFailDistribution,
    dropOffRate,
    terminationBreakdown: Array.from(terminationBreakdownMap.entries()).map(([reason, count]) => ({
      reason,
      count
    })),
    candidateMetrics
  });
}

export async function getCandidateAnalytics(req: import("express").Request, res: import("express").Response) {
  const candidate = await prisma.candidate.findFirst({
    where: {
      id: String(req.params.candidateId),
      deletedAt: null,
      ...(req.user?.role === "ADMIN" ? {} : { interview: { createdBy: req.user?.id } })
    },
    include: {
      interview: true,
      results: {
        include: {
          round: true,
          violations: true
        },
        orderBy: {
          createdAt: "asc"
        }
      }
    }
  }) as any;

  if (!candidate) {
    throw new AppError("Candidate not found.", 404);
  }

  const scoreCards = (candidate.results as any[]).map((result: any) => ({
    roundId: result.roundId,
    roundName: result.round.name,
    createdAt: result.createdAt,
    ...extractScores(result),
    violations: result.violations
  }));

  return res.json({
    candidate: {
      id: candidate.id,
      email: candidate.email,
      status: candidate.status,
      interviewName: candidate.interview.name
    },
    metrics: {
      overallScore: average(scoreCards.map((item: any) => item.round_score)),
      communicationScore: average(scoreCards.map((item: any) => item.communication_score)),
      behaviorScore: average(scoreCards.map((item: any) => item.behavior_score)),
      engagementScore: average(scoreCards.map((item: any) => item.engagement_score))
    },
    rounds: scoreCards
  });
}
