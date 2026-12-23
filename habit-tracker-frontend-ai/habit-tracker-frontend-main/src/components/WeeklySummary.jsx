import { useEffect, useState } from "react";
import API from "../services/api";

function WeeklySummary({ refreshTrigger }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchWeeklySummary();
  }, [refreshTrigger]);

  const fetchWeeklySummary = async () => {
    try {
      setLoading(true);
      const result = await API.get("/api/analytics/weekly");
      setSummary(result.data);
      setError("");
    } catch (err) {
      console.error("Error fetching weekly summary:", err);
      setError("Failed to load weekly summary");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8 text-indigo-600 dark:text-indigo-300">
        Loading summary...
      </div>
    );
  }

  if (error) {
    return <div className="text-center py-8 text-red-500 dark:text-red-400">{error}</div>;
  }

  if (!summary) {
    return null;
  }

  return (
    <div className="bg-white/70 dark:bg-slate-800/50 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-8 mb-10 hover:border-indigo-300/40 dark:hover:border-indigo-400/35 transition-all">
      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">
        📊 Weekly Summary
      </h2>

      {/* Weekly Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-indigo-500/15 to-indigo-400/5 rounded-xl p-6 border border-indigo-400/20">
          <p className="text-indigo-700 dark:text-indigo-300 font-semibold text-sm">Total Logs This Week</p>
          <p className="text-4xl font-bold text-indigo-600 dark:text-indigo-300 mt-3">{summary.totalLogsThisWeek}</p>
        </div>
        <div className="bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-700/50 dark:to-slate-800/50 rounded-xl p-6 border border-slate-200 dark:border-slate-600">
          <p className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Daily Average</p>
          <p className="text-4xl font-bold text-slate-900 dark:text-white mt-3">{summary.weekAverage}</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-500/15 to-emerald-400/5 rounded-xl p-6 border border-emerald-400/20">
          <p className="text-emerald-700 dark:text-emerald-300 font-semibold text-sm">Completion Rate</p>
          <p className="text-4xl font-bold text-emerald-600 dark:text-emerald-300 mt-3">
            {summary.dailyStats && summary.dailyStats.length > 0
              ? Math.round(
                  summary.dailyStats.reduce((sum, day) => sum + day.completionRate, 0) /
                    summary.dailyStats.length
                )
              : 0}
            %
          </p>
        </div>
      </div>

      {/* Daily Stats Chart */}
      <div className="mb-8">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Daily Completion Rate</h3>
        <div className="bg-white/80 dark:bg-slate-900/30 rounded-lg p-6 border border-slate-200 dark:border-slate-700">
          <div className="flex gap-2 items-end justify-between h-40">
            {summary.dailyStats && summary.dailyStats.map((day, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-gradient-to-t from-indigo-600 to-indigo-400 rounded-t-lg transition-all hover:from-indigo-700 hover:to-indigo-500"
                  style={{ height: `${Math.max(day.completionRate, 5)}%` }}
                  title={`${day.completionRate}% on ${day.date}`}
                ></div>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold mt-2">
                  {new Date(day.date).toLocaleDateString("en-US", { weekday: "short" })}
                </p>
                <p className="text-xs text-indigo-600 dark:text-indigo-300">{day.completionRate}%</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Performance */}
      <div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Category Performance</h3>
        <div className="space-y-3">
          {summary.categoryStats &&
            summary.categoryStats.map((category, idx) => (
              <div
                key={idx}
                className="bg-gradient-to-r from-white/70 to-slate-50 dark:from-slate-800/50 dark:to-slate-700/50 rounded-lg p-4 border border-slate-200 dark:border-slate-600 hover:border-indigo-300/40 dark:hover:border-indigo-400/30 transition-all"
              >
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white capitalize">
                      {category.name} ({category.completed}/{category.count})
                    </p>
                  </div>
                  <p className="text-lg font-bold text-indigo-600 dark:text-indigo-300">{category.completionRate}%</p>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-indigo-600 to-indigo-400 h-2 rounded-full transition-all"
                    style={{ width: `${category.completionRate}%` }}
                  ></div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

export default WeeklySummary;
