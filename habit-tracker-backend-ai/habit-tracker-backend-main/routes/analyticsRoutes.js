import express from "express";
import { getAnalytics, getWeeklySummary, getDailySummary, getStreaks } from "../controllers/analyticsController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getAnalytics);
router.get("/weekly", protect, getWeeklySummary);
router.get("/daily", protect, getDailySummary);
router.get("/streaks", protect, getStreaks);

export default router;