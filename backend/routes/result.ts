import { Router } from "express";
import multer from "multer";
import { authenticateJwt } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { apiRateLimit, publicRateLimit } from "../middleware/rateLimit";
import {
  createFollowUpQuestion,
  getCandidateResults,
  listResults,
  submitResult,
  transcribeAnswerAudio
} from "../controllers/resultController";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

router.post("/submit", publicRateLimit, asyncHandler(submitResult));
router.post("/transcribe", publicRateLimit, upload.single("audio"), asyncHandler(transcribeAnswerAudio));
router.post("/follow-up", publicRateLimit, asyncHandler(createFollowUpQuestion));
router.get("/interview/:interviewId", authenticateJwt, apiRateLimit, asyncHandler(listResults));
router.get("/candidate/:candidateId", authenticateJwt, apiRateLimit, asyncHandler(getCandidateResults));

export default router;

