import * as Notification from "../models/notificationModel.js";
import * as Habit from "../models/habitModel.js";

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export const createNotification = async (req, res) => {
  try {
    const { habit_id, title, message, notification_time, is_recurring } = req.body;

    if (habit_id) {
      const owned = await Habit.getHabitById(habit_id, req.user.id);
      if (!owned.data) return res.status(404).json({ message: "Habit not found" });
    }

    const notification = {
      user_id: req.user.id,
      habit_id: habit_id || null,
      title,
      message,
      notification_time,
      is_recurring: is_recurring || false,
      is_read: false,
      created_at: new Date().toISOString(),
    };

    const result = await Notification.createNotification(notification);
    if (result.error) throw result.error;
    res.status(201).json({ message: "Notification created", data: result.data[0] });
  } catch (error) {
    console.error("Create notification error:", error);
    res.status(500).json({ message: "Error creating notification", error: error.message });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const { habit_id } = req.query;
    const result = habit_id
      ? await Notification.getNotificationsByHabit(habit_id, req.user.id)
      : await Notification.getNotificationsByUser(req.user.id);
    if (result.error) throw result.error;
    res.json(result.data || []);
  } catch (error) {
    console.error("Get notifications error:", error);
    res.status(500).json({ message: "Error fetching notifications", error: error.message });
  }
};

export const getUnreadNotifications = async (req, res) => {
  try {
    const result = await Notification.getNotificationsByUser(req.user.id);
    if (result.error) throw result.error;
    const unread = (result.data || []).filter((n) => !n.is_read && !n.is_recurring);
    res.json({ count: unread.length, notifications: unread });
  } catch (error) {
    console.error("Get unread error:", error);
    res.status(500).json({ message: "Error fetching unread notifications", error: error.message });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const result = await Notification.markNotificationAsRead(req.params.id, req.user.id);
    if (result.error) throw result.error;
    if (!result.data?.length) return res.status(404).json({ message: "Notification not found" });
    res.json({ message: "Notification marked as read", data: result.data[0] });
  } catch (error) {
    res.status(500).json({ message: "Error marking notification as read", error: error.message });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const result = await Notification.deleteNotification(req.params.id, req.user.id);
    if (result.error) throw result.error;
    res.json({ message: "Notification deleted" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting notification", error: error.message });
  }
};

// Save a repeating reminder for one habit: one row per chosen weekday.
export const setReminder = async (req, res) => {
  try {
    const { habit_id, time, days_of_week } = req.body;

    if (!habit_id || !time || !Array.isArray(days_of_week) || days_of_week.length === 0) {
      return res.status(400).json({ message: "habit_id, time, and days_of_week are required" });
    }
    if (!/^\d{2}:\d{2}/.test(String(time))) {
      return res.status(400).json({ message: "time must look like 08:30" });
    }
    const days = [...new Set(days_of_week.map((d) => String(d).slice(0, 3).toUpperCase()))];
    if (days.some((d) => !DAYS.includes(d))) {
      return res.status(400).json({ message: "days_of_week must be MON, TUE, WED, THU, FRI, SAT or SUN" });
    }

    const habitRes = await Habit.getHabitById(habit_id, req.user.id);
    const habit = habitRes.data;
    if (!habit) return res.status(404).json({ message: "Habit not found" });

    // replace this habit's existing repeating reminders
    const existing = await Notification.getNotificationsByUser(req.user.id);
    if (existing.error) throw existing.error;
    const old = (existing.data || []).filter((n) => String(n.habit_id) === String(habit_id) && n.is_recurring);
    for (const reminder of old) {
      await Notification.deleteNotification(reminder.id, req.user.id);
    }

    const created = [];
    for (const day of days) {
      const result = await Notification.createNotification({
        user_id: req.user.id,
        habit_id,
        title: `Reminder: ${habit.title}`,
        message: `Time to log your ${habit.title} habit!`,
        notification_time: String(time).slice(0, 5),
        notification_day: day,
        is_recurring: true,
        is_read: false,
        created_at: new Date().toISOString(),
      });
      // before: a failed insert was ignored and the user was told it worked
      if (result.error) throw result.error;
      created.push(result.data[0]);
    }

    res.status(201).json({
      message: `Reminder set for ${days.length} day${days.length > 1 ? "s" : ""}`,
      data: created,
    });
  } catch (error) {
    console.error("Set reminder error:", error);
    res.status(500).json({
      message: "Could not save the reminder. Your notifications table may be missing a column.",
      error: error.message,
    });
  }
};