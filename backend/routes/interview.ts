import { Router } from "express";
import multer from "multer";
import { authenticateJwt } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { apiRateLimit } from "../middleware/rateLimit";
import {
  createInterview,
  generateQuestions,
  generateResumeQuestions,
  getInterview,
  listInterviews,
  updateInterview
} from "../controllers/interviewController";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.use(authenticateJwt, apiRateLimit);
router.get("/", asyncHandler(listInterviews));
router.post("/", asyncHandler(createInterview));
router.get("/:id", asyncHandler(getInterview));
router.put("/:id", asyncHandler(updateInterview));
router.post("/:id/questions/generate", asyncHandler(generateQuestions));
router.post("/:id/questions/generate-resume", upload.single("resume"), asyncHandler(generateResumeQuestions));

export default router;

