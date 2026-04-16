import { Router } from "express";
import { authenticateJwt } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { apiRateLimit } from "../middleware/rateLimit";
import { sendBulkInvites, sendSingleInvite } from "../controllers/emailController";

const router = Router();

router.use(authenticateJwt, apiRateLimit);
router.post("/send-single", asyncHandler(sendSingleInvite));
router.post("/send-bulk", asyncHandler(sendBulkInvites));

export default router;
