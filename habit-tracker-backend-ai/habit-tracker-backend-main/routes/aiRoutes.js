import express from "express";
import {
  getAIStatus,
  coachChat,
  getInsights,
  suggestHabits,
  parseQuickLog,
  getMoodSummary,
} from "../controllers/aiController.js";
import { protect } from "../middleware/authMiddleware.js";
import { aiRateLimit } from "../middleware/aiRateLimit.js";

const router = express.Router();

router.use(protect);

router.get("/status", getAIStatus);
router.get("/mood-summary", getMoodSummary);
router.get("/insights", aiRateLimit, getInsights);
router.post("/coach", aiRateLimit, coachChat);
router.post("/suggest-habits", aiRateLimit, suggestHabits);
router.post("/quick-log", aiRateLimit, parseQuickLog);

export default router;
