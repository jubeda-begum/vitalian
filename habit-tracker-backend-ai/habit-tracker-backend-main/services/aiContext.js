import { supabase } from "../config/supabaseClient.js";

/**
 * Builds a compact, summarised snapshot of a user's habit data for the AI.
 * We send summaries (rates, streaks, trends), not raw rows: cheaper and better answers.
 *
 * Dates are handled as UTC "YYYY-MM-DD" strings, the same way analyticsController does,
 * so numbers here match what the dashboard shows.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const toDateStr = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().split("T")[0];
};

const shiftDay = (dateStr, delta) =>
  toDateStr(new Date(new Date(`${dateStr}T00:00:00Z`).getTime() + delta * DAY_MS));

const lastNDays = (n, today) => Array.from({ length: n }, (_, i) => shiftDay(today, -(n - 1 - i)));

// the habit_logs table stores the day in `date`; fall back to other common names
const logDateOf = (log) => toDateStr(log.date || log.log_date || log.created_at);

const avg = (nums) => (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null);
const round1 = (n) => (n === null ? null : Math.round(n * 10) / 10);

export async function buildUserContext(userId, { days = 30 } = {}) {
  const today = toDateStr(new Date());

  const { data: habitsData, error: habitsError } = await supabase
    .from("habits")
    .select("*")
    .eq("user_id", userId);
  if (habitsError) throw habitsError;
  const habits = habitsData || [];

  let logs = [];
  if (habits.length) {
    const { data, error } = await supabase
      .from("habit_logs")
      .select("*")
      .in("habit_id", habits.map((h) => h.id));
    if (error) throw error;
    logs = data || [];
  }

  const { data: moodData } = await supabase.from("moods").select("*").eq("user_id", userId);
  const moods = moodData || [];

  const windowDays = lastNDays(days, today);
  const windowSet = new Set(windowDays);
  const week = lastNDays(7, today);

  // habit_id -> Set of completion dates
  const datesByHabit = new Map(habits.map((h) => [String(h.id), new Set()]));
  logs.forEach((log) => {
    const d = logDateOf(log);
    const set = datesByHabit.get(String(log.habit_id));
    if (d && set) set.add(d);
  });

  const habitSummaries = habits.map((habit) => {
    const dates = datesByHabit.get(String(habit.id));
    const frequency = habit.frequency || "daily";
    const weeklyTarget = frequency === "weekly" ? 1 : 7;

    const doneLast7 = week.filter((d) => dates.has(d)).length;
    const doneLast30 = windowDays.filter((d) => dates.has(d)).length;
    const doneToday = dates.has(today);

    // current streak, same rule as the dashboard (must include today)
    let currentStreak = 0;
    if (doneToday) {
      let cursor = today;
      while (dates.has(cursor)) {
        currentStreak++;
        cursor = shiftDay(cursor, -1);
      }
    }
    // a streak that is alive but not yet extended today
    const streakAtRisk = !doneToday && dates.has(shiftDay(today, -1));
    let streakIfDoneToday = 0;
    if (streakAtRisk) {
      let cursor = shiftDay(today, -1);
      while (dates.has(cursor)) {
        streakIfDoneToday++;
        cursor = shiftDay(cursor, -1);
      }
      streakIfDoneToday += 1;
    }

    // best streak ever
    const sorted = [...dates].sort();
    let best = 0;
    let run = 0;
    let prev = null;
    sorted.forEach((d) => {
      run = prev && shiftDay(prev, 1) === d ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    });

    return {
      id: habit.id,
      title: habit.title,
      category: habit.category || "general",
      frequency,
      description: habit.description || null,
      doneToday,
      doneLast7,
      weeklyRate: Math.min(100, Math.round((doneLast7 / weeklyTarget) * 100)),
      monthlyRate:
        frequency === "weekly"
          ? Math.min(100, Math.round((doneLast30 / Math.max(1, Math.round(days / 7))) * 100))
          : Math.round((doneLast30 / days) * 100),
      currentStreak,
      bestStreak: best,
      streakAtRisk,
      streakIfDoneToday,
      lastDone: sorted.length ? sorted[sorted.length - 1] : null,
    };
  });

  // per-day completions for the last 7 days (for charts and for the AI)
  const weekDays = week.map((date) => {
    const completed = habits.filter((h) => datesByHabit.get(String(h.id)).has(date)).length;
    return { date, completed, total: habits.length };
  });

  // mood summary + a simple habit/mood relationship
  const moodByDate = new Map();
  moods.forEach((m) => {
    const d = toDateStr(m.date || m.created_at);
    const v = Number(m.mood);
    if (d && Number.isFinite(v) && windowSet.has(d)) moodByDate.set(d, v);
  });
  const moodValues = [...moodByDate.values()];
  const recentMood = week.map((d) => moodByDate.get(d)).filter((v) => v !== undefined);

  let moodLink = null;
  if (habits.length && moodByDate.size >= 6) {
    const activeDays = [];
    const quietDays = [];
    moodByDate.forEach((mood, date) => {
      const completed = habits.filter((h) => datesByHabit.get(String(h.id)).has(date)).length;
      (completed >= Math.ceil(habits.length / 2) ? activeDays : quietDays).push(mood);
    });
    if (activeDays.length >= 3 && quietDays.length >= 3) {
      moodLink = {
        avgMoodOnActiveDays: round1(avg(activeDays)),
        avgMoodOnQuietDays: round1(avg(quietDays)),
      };
    }
  }

  const doneToday = habitSummaries.filter((h) => h.doneToday).length;

  return {
    today,
    totals: {
      habits: habits.length,
      doneToday,
      completionToday: habits.length ? Math.round((doneToday / habits.length) * 100) : 0,
      completionsLast7: weekDays.reduce((s, d) => s + d.completed, 0),
      avgWeeklyRate: habitSummaries.length
        ? Math.round(avg(habitSummaries.map((h) => h.weeklyRate)))
        : 0,
      longestStreak: Math.max(0, ...habitSummaries.map((h) => h.bestStreak)),
      activeStreaks: habitSummaries.filter((h) => h.currentStreak > 0).length,
    },
    habits: habitSummaries,
    weekDays,
    mood: {
      entriesLast30: moodValues.length,
      avgLast30: round1(avg(moodValues)),
      avgLast7: round1(avg(recentMood)),
      moodLink,
    },
  };
}

/** Compact JSON string for prompts: drops fields the model doesn't need. */
export function contextForPrompt(ctx) {
  return JSON.stringify({
    today: ctx.today,
    totals: ctx.totals,
    habits: ctx.habits.map((h) => ({
      id: h.id,
      title: h.title,
      category: h.category,
      frequency: h.frequency,
      doneToday: h.doneToday,
      doneLast7Days: h.doneLast7,
      weeklyRate: `${h.weeklyRate}%`,
      monthlyRate: `${h.monthlyRate}%`,
      currentStreak: h.currentStreak,
      bestStreak: h.bestStreak,
      streakAtRisk: h.streakAtRisk,
      lastDone: h.lastDone,
    })),
    last7Days: ctx.weekDays,
    mood: ctx.mood,
  });
}
