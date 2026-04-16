import { Router } from "express";
import { authenticateJwt } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { apiRateLimit, publicRateLimit } from "../middleware/rateLimit";
import { getLiveMonitoring, logProctoringEvent } from "../controllers/proctoringController";

const router = Router();

router.post("/event", publicRateLimit, asyncHandler(logProctoringEvent));
router.get("/live/:interviewId", authenticateJwt, apiRateLimit, asyncHandler(getLiveMonitoring));

export default router;
