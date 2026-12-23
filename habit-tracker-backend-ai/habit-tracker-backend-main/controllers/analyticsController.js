import * as Habit from "../models/habitModel.js";
import * as HabitLog from "../models/habitLogModel.js";
import { calculateWellnessScore } from "../utils/wellnessCalculator.js";

// helper to ensure we don't proceed when Supabase returns an error
const ensureData = (response) => {
  if (!response) return [];
  if (response.error) throw response.error;
  return response.data || [];
};

/* =====================================================
   HELPER - SAFE DATE EXTRACTOR
===================================================== */
const getDateString = (dateValue) => {
  if (!dateValue) return null;
  try {
    return new Date(dateValue).toISOString().split("T")[0];
  } catch {
    return null;
  }
};

/* =====================================================
   GET ANALYTICS
===================================================== */
export const getAnalytics = async (req, res) => {
  try {
    const habitsRes = await Habit.getHabitsByUser(req.user.id);
    const habits = ensureData(habitsRes);

    let logs = [];

    for (let habit of habits) {
      const logRes = await HabitLog.getHabitLogs(habit.id);
      const habitLogs = ensureData(logRes);
      logs.push(...habitLogs);
    }

    const wellnessScore = calculateWellnessScore(habits, logs);

    return res.json({
      totalHabits: habits.length,
      totalLogs: logs.length,
      wellnessScore
    });

  } catch (error) {
    console.error("Get analytics error:", error);
    return res.status(500).json({
      message: "Failed to fetch analytics",
      error: error.message
    });
  }
};

/* =====================================================
   DAILY SUMMARY  ✅ ADDED THIS
===================================================== */
export const getDailySummary = async (req, res) => {
  try {
    const habitsRes = await Habit.getHabitsByUser(req.user.id);
    const habits = ensureData(habitsRes);

    const todayStr = getDateString(new Date());

    let completedCount = 0;

    for (let habit of habits) {
      const logRes = await HabitLog.getHabitLogs(habit.id);
      const logs = ensureData(logRes);

      const todayLog = logs.find(
        (log) => getDateString((log.date || log.log_date || log.created_at)) === todayStr
      );

      if (todayLog) completedCount++;
    }

    const completionRate =
      habits.length > 0
        ? Math.round((completedCount / habits.length) * 100)
        : 0;

    return res.json({
      date: todayStr,
      totalHabits: habits.length,
      completedToday: completedCount,
      completionRate
    });

  } catch (error) {
    console.error("Daily summary error:", error);
    return res.status(500).json({
      message: "Failed to fetch daily summary",
      error: error.message
    });
  }
};

/* =====================================================
   WEEKLY SUMMARY
===================================================== */
export const getWeeklySummary = async (req, res) => {
  try {
    const habitsRes = await Habit.getHabitsByUser(req.user.id);
    const habits = ensureData(habitsRes);

    const today = new Date();
    const todayStr = getDateString(today);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 6);
    const sevenDaysAgoStr = getDateString(sevenDaysAgo);

    let logs = [];

    for (let habit of habits) {
      const logRes = await HabitLog.getHabitLogs(habit.id);
      const habitLogs = ensureData(logRes);

      habitLogs.forEach(log => {
        const logDateStr = getDateString((log.date || log.log_date || log.created_at));
        if (
          logDateStr &&
          logDateStr >= sevenDaysAgoStr &&
          logDateStr <= todayStr
        ) {
          logs.push(log);
        }
      });
    }

    const logsByDate = {};

    logs.forEach(log => {
      const dateStr = getDateString((log.date || log.log_date || log.created_at));
      if (!dateStr) return;

      if (!logsByDate[dateStr]) logsByDate[dateStr] = 0;
      logsByDate[dateStr]++;
    });

    const dailyStats = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);

      const dateStr = getDateString(d);
      const completed = logsByDate[dateStr] || 0;

      dailyStats.push({
        date: dateStr,
        completed,
        total: habits.length,
        completionRate:
          habits.length > 0
            ? Math.round((completed / habits.length) * 100)
            : 0
      });
    }

    // Category stats (for dashboard visuals)
    const habitsById = new Map(habits.map((h) => [h.id, h]));
    const categoryAgg = {};
    logs.forEach((log) => {
      const habit = habitsById.get(log.habit_id);
      const category = habit?.category || "uncategorized";
      if (!categoryAgg[category]) {
        categoryAgg[category] = { name: category, count: 0, completed: 0 };
      }
      categoryAgg[category].completed += 1;
    });

    habits.forEach((h) => {
      const category = h.category || "uncategorized";
      if (!categoryAgg[category]) {
        categoryAgg[category] = { name: category, count: 0, completed: 0 };
      }
      categoryAgg[category].count += 1;
    });

    const categoryStats = Object.values(categoryAgg).map((c) => {
      const totalPossible = (c.count || 0) * 7;
      const completionRate =
        totalPossible > 0 ? Math.round((c.completed / totalPossible) * 100) : 0;
      return {
        name: c.name,
        count: c.count,
        completed: c.completed,
        completionRate,
      };
    });

    return res.json({
      dailyStats,
      categoryStats,
      totalLogsThisWeek: logs.length,
      weekAverage: logs.length > 0 ? Math.round(logs.length / 7) : 0
    });

  } catch (error) {
    console.error("Weekly summary error:", error);
    return res.status(500).json({
      message: "Error fetching weekly summary",
      error: error.message
    });
  }
};

/* =====================================================
   STREAKS
===================================================== */
export const getStreaks = async (req, res) => {
  try {
    const habitsRes = await Habit.getHabitsByUser(req.user.id);
    const habits = ensureData(habitsRes);

    const streakResults = [];

    for (let habit of habits) {
      const logsRes = await HabitLog.getHabitLogs(habit.id);
      const logs = ensureData(logsRes);

      const logDates = logs
        .map(log => getDateString((log.date || log.log_date || log.created_at)))
        .filter(Boolean)
        .sort((a, b) => new Date(a) - new Date(b));

      let maxStreak = 0;
      let tempStreak = 0;
      let prevDate = null;

      for (let date of logDates) {
        if (!prevDate) {
          tempStreak = 1;
        } else {
          const diff =
            (new Date(date) - new Date(prevDate)) /
            (1000 * 60 * 60 * 24);

          tempStreak = diff === 1 ? tempStreak + 1 : 1;
        }

        maxStreak = Math.max(maxStreak, tempStreak);
        prevDate = date;
      }

      let currentStreak = 0;
      const todayStr = getDateString(new Date());

      if (logDates.includes(todayStr)) {
        currentStreak = 1;

        let checkDate = new Date();
        while (true) {
          checkDate.setDate(checkDate.getDate() - 1);
          const prevStr = getDateString(checkDate);

          if (logDates.includes(prevStr)) {
            currentStreak++;
          } else {
            break;
          }
        }
      }

      streakResults.push({
        id: habit.id,
        title: habit.title,
        category: habit.category,
        currentStreak,
        maxStreak
      });
    }

    return res.json(streakResults);

  } catch (error) {
    console.error("Get streaks error:", error);
    return res.status(500).json({
      message: "Failed to fetch streaks",
      error: error.message
    });
  }
};