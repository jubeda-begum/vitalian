import * as Habit from "../models/habitModel.js";
import * as HabitLog from "../models/habitLogModel.js";
import * as Mood from "../models/moodModel.js";

// only these fields can be written from the browser (blocks changing user_id, id, etc.)
const HABIT_FIELDS = ["title", "category", "frequency", "description", "goal_value", "reminder_enabled"];
const pickHabitFields = (body = {}) =>
  Object.fromEntries(HABIT_FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

export const createHabit = async (req, res) => {
  try {
    const fields = pickHabitFields(req.body);
    if (!fields.title || !String(fields.title).trim()) {
      return res.status(400).json({ message: "Habit title is required" });
    }
    const habit = await Habit.createHabit({
      ...fields,
      user_id: req.user.id
    });
    if (habit.error) throw habit.error;
    return res.status(201).json(habit.data);
  } catch (error) {
    console.error("Create habit error:", error);
    return res.status(500).json({ message: "Failed to create habit", error: error.message });
  }
};

export const getHabits = async (req, res) => {
  try {
    const habits = await Habit.getHabitsByUser(req.user.id);
    if (habits.error) throw habits.error;
    return res.json(habits.data || []);
  } catch (error) {
    console.error("Get habits error:", error);
    return res.status(500).json({ message: "Failed to fetch habits", error: error.message });
  }
};

export const updateHabit = async (req, res) => {
  try {
    const updated = await Habit.updateHabit(req.params.id, req.user.id, pickHabitFields(req.body));
    if (updated.error) throw updated.error;
    if (!updated.data?.length) return res.status(404).json({ message: "Habit not found" });
    return res.json(updated.data);
  } catch (error) {
    console.error("Update habit error:", error);
    return res.status(500).json({ message: "Failed to update habit", error: error.message });
  }
};

export const deleteHabit = async (req, res) => {
  try {
    const removed = await Habit.deleteHabit(req.params.id, req.user.id);
    if (removed.error) throw removed.error;
    if (!removed.data?.length) return res.status(404).json({ message: "Habit not found" });
    return res.json({ message: "Habit deleted" });
  } catch (error) {
    console.error("Delete habit error:", error);
    return res.status(500).json({ message: "Failed to delete habit", error: error.message });
  }
};

export const logCompletion = async (req, res) => {
  try {
    const owned = await Habit.getHabitById(req.params.id, req.user.id);
    if (owned.error) throw owned.error;
    if (!owned.data) return res.status(404).json({ message: "Habit not found" });

    const log = await HabitLog.logHabit({
      habit_id: req.params.id,
      user_id: req.user.id,
      date: new Date().toISOString().split("T")[0],
      completed: true
    });
    if (log.error) throw log.error;
    return res.json(log.data);
  } catch (error) {
    console.error("Log completion error:", error);
    return res.status(500).json({ message: "Failed to log completion", error: error.message });
  }
};

export const addMood = async (req, res) => {
  try {
    const mood = await Mood.addMood({
      user_id: req.user.id,
      mood: req.body.mood,
      date: new Date()
    });
    if (mood.error) throw mood.error;
    return res.json(mood.data);
  } catch (error) {
    console.error("Add mood error:", error);
    return res.status(500).json({ message: "Failed to add mood", error: error.message });
  }
};

export const getMoods = async (req, res) => {
  try {
    const moods = await Mood.getMoodsByUser(req.user.id);
    if (moods.error) throw moods.error;
    return res.json(moods.data || []);
  } catch (error) {
    console.error("Get moods error:", error);
    return res.status(500).json({ message: "Failed to fetch moods", error: error.message });
  }
};