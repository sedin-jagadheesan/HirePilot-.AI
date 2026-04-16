import { Router } from "express";
import { generateQuestions } from "../controllers/aiController";
import { authenticateJwt } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { apiRateLimit } from "../middleware/rateLimit";

const router = Router();

router.use(authenticateJwt, apiRateLimit);
router.post("/generate-questions", asyncHandler(generateQuestions));

export default router;
