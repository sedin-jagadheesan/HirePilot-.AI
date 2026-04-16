import { Router } from "express";
import { authenticateJwt } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { apiRateLimit } from "../middleware/rateLimit";
import {
  getCandidateAnalytics,
  getDashboardOverview,
  getInterviewAnalytics
} from "../controllers/analyticsController";

const router = Router();

router.use(authenticateJwt, apiRateLimit);
router.get("/dashboard", asyncHandler(getDashboardOverview));
router.get("/interview/:interviewId", asyncHandler(getInterviewAnalytics));
router.get("/candidate/:candidateId", asyncHandler(getCandidateAnalytics));

export default router;
