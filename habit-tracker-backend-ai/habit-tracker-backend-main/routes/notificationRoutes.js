import express from "express";
import {
  createNotification,
  getNotifications,
  getUnreadNotifications,
  markAsRead,
  deleteNotification,
  setReminder
} from "../controllers/notificationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createNotification);
router.get("/", protect, getNotifications);
router.get("/unread", protect, getUnreadNotifications);
router.post("/set-reminder", protect, setReminder);
router.put("/:id/read", protect, markAsRead);
router.delete("/:id", protect, deleteNotification);

export default router;
