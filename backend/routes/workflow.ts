import { Router } from "express";
import { authenticateJwt } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { apiRateLimit } from "../middleware/rateLimit";
import {
  createWorkflowRule,
  deleteWorkflowRule,
  listWorkflowRules,
  updateWorkflowRule
} from "../controllers/workflowController";

const router = Router();

router.use(authenticateJwt, apiRateLimit);
router.get("/", asyncHandler(listWorkflowRules));
router.post("/", asyncHandler(createWorkflowRule));
router.put("/:ruleId", asyncHandler(updateWorkflowRule));
router.delete("/:ruleId", asyncHandler(deleteWorkflowRule));

export default router;
