import { useEffect, useState } from "react";
import api from "@/services/api";
import WeeklySummary from "@/components/WeeklySummary";
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Award,
  AlertTriangle,
  BarChart2,
} from "lucide-react";
import AppShell from "@/components/AppShell";

function Analytics() {
  const [overview, setOverview] = useState(null);
  const [streaks, setStreaks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const [analyticsRes, streaksRes] = await Promise.all([
        api.get("/api/analytics"),
        api.get("/api/analytics/streaks"),
      ]);

      setOverview(analyticsRes.data || null);
      setStreaks(streaksRes.data || []);
    } catch (err) {
      console.error("Error loading analytics:", err);
      setError("Failed to load analytics. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const sortedByCurrent = [...streaks].sort(
    (a, b) => (b.currentStreak || 0) - (a.currentStreak || 0)
  );

  const bestHabits = sortedByCurrent.slice(0, 3);
  const worstHabits = streaks
    .filter((h) => (h.currentStreak || 0) === 0)
    .slice(0, 3);

  const categoryStats = streaks.reduce((acc, s) => {
    const key = s.category || "uncategorized";
    if (!acc[key]) {
      acc[key] = { name: key, count: 0, totalCurrent: 0, totalMax: 0 };
    }
    acc[key].count += 1;
    acc[key].totalCurrent += s.currentStreak || 0;
    acc[key].totalMax += s.maxStreak || 0;
    return acc;
  }, {});

  const categoryList = Object.values(categoryStats).map((c) => ({
    ...c,
    avgCurrent: c.count ? Math.round(c.totalCurrent / c.count) : 0,
    avgMax: c.count ? Math.round(c.totalMax / c.count) : 0,
  }));

  const mostNeglected = [...categoryList]
    .sort((a, b) => a.avgCurrent - b.avgCurrent)
    .slice(0, 2);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-white flex items-center justify-center">
        <p className="text-lg">Loading analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-white flex items-center justify-center">
        <p className="text-lg text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">
              <BarChart2 className="w-8 h-8 text-indigo-400" />
              Habit Analytics
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-2">
              Deep dive into your habits, streaks, and overall wellness.
            </p>
          </div>
        </div>

        {/* Overview cards */}
        {overview && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-lg">
              <p className="text-sm text-slate-600 dark:text-slate-400">Wellness Score</p>
              <div className="flex items-end justify-between mt-4">
                <p className="text-4xl font-extrabold text-indigo-400">
                  {overview.wellnessScore ?? 0}%
                </p>
                <Activity className="w-8 h-8 text-indigo-500" />
              </div>
              <p className="text-xs text-slate-500 mt-3">
                Based on recent habit completions across all categories.
              </p>
            </div>

            <div className="bg-white/70 dark:bg-white/5 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-lg">
              <p className="text-sm text-slate-600 dark:text-slate-400">Habits Tracked</p>
              <p className="text-4xl font-extrabold text-emerald-400 mt-4">
                {overview.totalHabits ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-3">
                Number of active habits currently in your routine.
              </p>
            </div>

            <div className="bg-white/70 dark:bg-white/5 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-lg">
              <p className="text-sm text-slate-600 dark:text-slate-400">Total Logs</p>
              <p className="text-4xl font-extrabold text-amber-400 mt-4">
                {overview.totalLogs ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-3">
                Total check-ins recorded across all time.
              </p>
            </div>
          </div>
        )}

        {/* Weekly trends */}
        <WeeklySummary />

        {/* Best & worst habits */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-10">
          <div className="bg-white/70 dark:bg-slate-900/50 border border-emerald-400/30 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Best Performing Habits
              </h2>
              <Award className="w-6 h-6 text-emerald-400" />
            </div>

            {bestHabits.length === 0 ? (
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                Start logging habits to see your top performers here.
              </p>
            ) : (
              <div className="space-y-3">
                {bestHabits.map((habit) => (
                  <div
                    key={habit.id}
                    className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-emerald-400/20 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {habit.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 capitalize mt-1">
                        {habit.category} • Max streak {habit.maxStreak || 0} days
                      </p>
                    </div>
                    <p className="text-lg font-bold text-emerald-400">
                      {habit.currentStreak || 0}🔥
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white/70 dark:bg-slate-900/50 border border-red-400/30 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-red-400" />
                Habits That Need Attention
              </h2>
              <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>

            {worstHabits.length === 0 ? (
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                Great job – none of your habits are completely neglected right
                now.
              </p>
            ) : (
              <div className="space-y-3">
                {worstHabits.map((habit) => (
                  <div
                    key={habit.id}
                    className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-red-400/20 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {habit.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 capitalize mt-1">
                        {habit.category}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-red-300">
                      No recent streak • Try scheduling reminders
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Category balance */}
        {categoryList.length > 0 && (
          <div className="mt-10 bg-white/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-3">Category Balance</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              See which areas of your life (fitness, sleep, mindfulness, etc.)
              are getting the most consistent attention.
            </p>
            <div className="space-y-3">
              {categoryList.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span className="capitalize">
                      {cat.name} ({cat.count} habits)
                    </span>
                    <span>
                      Avg streak: {cat.avgCurrent} days • Best: {cat.avgMax} days
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-indigo-400 via-emerald-400 to-amber-400 h-2 rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, (cat.avgCurrent / (cat.avgMax || 1 || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {mostNeglected.length > 0 && (
              <div className="mt-6 bg-slate-50 dark:bg-slate-800/70 border border-amber-400/30 rounded-xl p-4">
                <p className="text-sm font-semibold text-amber-300 mb-2">
                  📉 Areas to focus on
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  You seem to be neglecting{" "}
                  {mostNeglected
                    .map((c) => c.name)
                    .join(" & ")
                    .replace(/_/g, " ")}
                  . Try adding a simple, low-effort habit there to balance your
                  wellness.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default Analytics;

