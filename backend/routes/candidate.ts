import { Router } from "express";
import { authenticateJwt } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { apiRateLimit, publicRateLimit } from "../middleware/rateLimit";
import {
  createSession,
  deleteCandidate,
  getSession,
  listCandidates,
  saveConsent,
  verifyLink,
  verifyOtp
} from "../controllers/candidateController";

const router = Router();

router.post("/verify-link", publicRateLimit, asyncHandler(verifyLink));
router.post("/verify-otp", publicRateLimit, asyncHandler(verifyOtp));
router.post("/consent", publicRateLimit, asyncHandler(saveConsent));
router.post("/session/start", publicRateLimit, asyncHandler(createSession));
router.get("/session/:candidateId", publicRateLimit, asyncHandler(getSession));

router.get("/", authenticateJwt, apiRateLimit, asyncHandler(listCandidates));
router.delete("/:candidateId", authenticateJwt, apiRateLimit, asyncHandler(deleteCandidate));

export default router;

