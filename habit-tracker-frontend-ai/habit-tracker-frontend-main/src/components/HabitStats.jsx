import { useEffect, useState } from "react";
import API from "../services/api";

function HabitStats({ habitId, refreshTrigger }) {
  const [stats, setStats] = useState({
    streak: 0,
    maxStreak: 0,
    weekCompletion: 0,
    totalLogged: 0
  });

  useEffect(() => {
    fetchHabitStats();
  }, [habitId, refreshTrigger]);

  const fetchHabitStats = async () => {
    try {
      const streaksRes = await API.get("/api/analytics/streaks");
      const streaks = streaksRes?.data || [];
      const habitStreak = streaks.find((s) => s.id === habitId) || {};

      const analyticsRes = await API.get("/api/analytics/weekly");
      const dailyStats = analyticsRes?.data?.dailyStats || [];
      const weekCompletion =
        dailyStats.length > 0
          ? Math.round(
              dailyStats.reduce((sum, d) => sum + (d.completionRate || 0), 0) /
                dailyStats.length
            )
          : 0;

      setStats({
        streak: habitStreak.currentStreak || 0,
        maxStreak: habitStreak.maxStreak || 0,
        weekCompletion,
        totalLogged: analyticsRes?.data?.totalLogsThisWeek || 0
      });
    } catch (error) {
      console.error("Stats error:", error);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2 text-sm">
      <div className="bg-slate-100 dark:bg-slate-700/30 rounded-lg p-2 border border-slate-200 dark:border-slate-600/50">
        <p className="text-xs text-slate-600 dark:text-slate-400">Streak</p>
        <p className="text-lg font-bold text-amber-500 dark:text-amber-400 mt-0.5">
          {stats.streak}🔥
        </p>
      </div>
      <div className="bg-slate-100 dark:bg-slate-700/30 rounded-lg p-2 border border-slate-200 dark:border-slate-600/50">
        <p className="text-xs text-slate-600 dark:text-slate-400">Max</p>
        <p className="text-lg font-bold text-emerald-500 dark:text-emerald-400 mt-0.5">
          {stats.maxStreak}📈
        </p>
      </div>
    </div>
  );
}

export default HabitStats;

console.log("Habit ID:", habitId);