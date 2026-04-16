import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { authenticateJwt } from "../middleware/auth";
import { authRateLimit } from "../middleware/rateLimit";
import { login, me, register } from "../controllers/authController";

const router = Router();

router.post("/register", authRateLimit, asyncHandler(register));
router.post("/login", authRateLimit, asyncHandler(login));
router.get("/me", authenticateJwt, asyncHandler(me));

export default router;

