import express from "express";
import {
  createHabit,
  getHabits,
  updateHabit,
  deleteHabit,
  logCompletion,
  addMood,
  getMoods
} from "../controllers/habitController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", createHabit);
router.get("/", getHabits);
router.put("/:id", updateHabit);
router.delete("/:id", deleteHabit);
router.post("/:id/log", logCompletion);

router.post("/mood", addMood);
router.get("/mood", getMoods);

export default router;