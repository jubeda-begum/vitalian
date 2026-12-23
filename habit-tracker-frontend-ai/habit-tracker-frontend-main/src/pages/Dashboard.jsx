import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "@/services/api";
import { AuthContext } from "../context/AuthContext";
import { Plus, Sparkles, TrendingDown, TrendingUp, Check } from "lucide-react";
import AppShell from "@/components/AppShell";
import TodayRing from "@/components/dashboard/TodayRing";
import StatStrip from "@/components/dashboard/StatStrip";
import WeekChart from "@/components/dashboard/WeekChart";
import HabitCard from "@/components/dashboard/HabitCard";
import HabitFormDialog from "@/components/dashboard/HabitFormDialog";
import AIInsightsCard from "@/components/ai/AIInsightsCard";
import QuickLog from "@/components/ai/QuickLog";
import HabitSuggestionsDialog from "@/components/ai/HabitSuggestionsDialog";
import { fetchInsights, aiErrorMessage } from "@/services/aiApi";
import { getCategory } from "@/lib/categories";

// the backend counts days in UTC, so the dashboard does too
const todayUTC = () => new Date().toISOString().split("T")[0];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
};

function Dashboard() {
  const { user } = useContext(AuthContext);
  const firstName = user?.name?.trim()?.split(/\s+/)[0];

  const [habits, setHabits] = useState([]);
  const [loadingHabits, setLoadingHabits] = useState(true);
  const [streaks, setStreaks] = useState([]);
  const [weekly, setWeekly] = useState({ dailyStats: [], categoryStats: [], totalLogsThisWeek: 0 });
  const [score, setScore] = useState(0);
  const [scoreDelta, setScoreDelta] = useState(null);

  const [busyId, setBusyId] = useState(null);
  const [justDone, setJustDone] = useState(new Set());
  const [notice, setNotice] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [suggestOpen, setSuggestOpen] = useState(false);

  const [insights, setInsights] = useState({ status: "loading", ai: null, error: "", refreshing: false });

  /* ---------- data loading ---------- */

  const loadHabits = useCallback(async () => {
    try {
      const res = await api.get("/api/habits");
      setHabits(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Load habits error:", err);
    } finally {
      setLoadingHabits(false);
    }
  }, []);

  const loadScore = useCallback(async () => {
    try {
      const last = localStorage.getItem("wellnessScore");
      const res = await api.get("/api/analytics");
      const next = res.data?.wellnessScore || 0;
      setScore(next);
      setScoreDelta(last === null || !Number.isFinite(Number(last)) ? null : next - Number(last));
      localStorage.setItem("wellnessScore", String(next));
    } catch {
      setScore(0);
    }
  }, []);

  const loadStreaks = useCallback(async () => {
    try {
      const res = await api.get("/api/analytics/streaks");
      setStreaks(res.data || []);
    } catch (err) {
      console.error("Load streaks error:", err);
    }
  }, []);

  const loadWeekly = useCallback(async () => {
    try {
      const res = await api.get("/api/analytics/weekly");
      setWeekly({
        dailyStats: res.data?.dailyStats || [],
        categoryStats: res.data?.categoryStats || [],
        totalLogsThisWeek: res.data?.totalLogsThisWeek || 0,
      });
    } catch (err) {
      console.error("Load weekly error:", err);
    }
  }, []);

  const loadInsights = useCallback(async (refresh = false) => {
    setInsights((p) => ({ ...p, status: p.ai && refresh ? p.status : "loading", refreshing: refresh, error: "" }));
    try {
      const data = await fetchInsights(refresh);
      if (!data.ai) {
        setInsights({ status: "empty", ai: null, error: "", refreshing: false });
      } else {
        setInsights({ status: "ready", ai: data.ai, error: "", refreshing: false });
      }
    } catch (err) {
      setInsights((p) => ({ status: "error", ai: p.ai, error: aiErrorMessage(err), refreshing: false }));
    }
  }, []);

  const refreshProgress = useCallback(
    () => Promise.all([loadHabits(), loadScore(), loadStreaks(), loadWeekly()]),
    [loadHabits, loadScore, loadStreaks, loadWeekly]
  );

  useEffect(() => {
    refreshProgress();
    loadInsights(false);
  }, [refreshProgress, loadInsights]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  /* ---------- actions ---------- */

  const handleLog = async (id) => {
    try {
      setBusyId(id);
      await api.post(`/api/habits/${id}/log`);
      setJustDone((prev) => new Set(prev).add(String(id)));
      await Promise.all([loadScore(), loadStreaks(), loadWeekly()]);
    } catch (err) {
      console.error("Log habit error:", err);
      setNotice("Couldn't mark that habit complete. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSave = async (payload) => {
    if (editingHabit?.id) {
      await api.put(`/api/habits/${editingHabit.id}`, payload);
    } else {
      await api.post("/api/habits", payload);
    }
    const wasEmpty = habits.length === 0;
    await refreshProgress();
    if (wasEmpty) loadInsights(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/habits/${id}`);
      await refreshProgress();
    } catch (err) {
      console.error("Delete habit error:", err);
      setNotice("Couldn't delete that habit. Please try again.");
    }
  };

  const openCreate = () => {
    setEditingHabit(null);
    setFormOpen(true);
  };
  const openEdit = (habit) => {
    setEditingHabit(habit);
    setFormOpen(true);
  };

  /* ---------- derived ---------- */

  const streakById = useMemo(() => new Map(streaks.map((s) => [String(s.id), s])), [streaks]);

  const isDone = useCallback(
    (id) => (streakById.get(String(id))?.currentStreak || 0) > 0 || justDone.has(String(id)),
    [streakById, justDone]
  );

  const ringHabits = habits.map((h) => ({ id: h.id, title: h.title, category: h.category, done: isDone(h.id) }));
  const doneCount = ringHabits.filter((h) => h.done).length;
  const remaining = habits.length - doneCount;

  const longestStreak = Math.max(0, ...streaks.map((s) => s.maxStreak || 0));
  const activeStreaks = streaks.filter((s) => (s.currentStreak || 0) > 0).length;

  const scoreHint =
    scoreDelta === null
      ? null
      : scoreDelta === 0
      ? { text: "Same as last visit" }
      : scoreDelta > 0
      ? { text: `Up ${scoreDelta} since last visit`, cls: "text-emerald-600 dark:text-emerald-400", icon: <TrendingUp className="h-3.5 w-3.5" /> }
      : { text: `Down ${Math.abs(scoreDelta)} since last visit`, cls: "text-red-500 dark:text-red-400", icon: <TrendingDown className="h-3.5 w-3.5" /> };

  const stats = [
    { label: "Wellness score", value: score, unit: "%", hint: scoreHint?.text, hintClass: scoreHint?.cls, hintIcon: scoreHint?.icon },
    { label: "Completed this week", value: weekly.totalLogsThisWeek, unit: weekly.totalLogsThisWeek === 1 ? "time" : "times" },
    { label: "Active streaks", value: activeStreaks, unit: `of ${habits.length}` },
    { label: "Longest streak", value: longestStreak, unit: longestStreak === 1 ? "day" : "days" },
  ];

  const aiPickId = insights.status === "ready" ? insights.ai?.focusHabit?.id : null;

  const dateLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <AppShell>
        <div className="mx-auto max-w-6xl space-y-8">
          {/* Header */}
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-400">{dateLabel}</p>
              <h1 className="mt-1 text-3xl font-bold md:text-4xl">
                {greeting()}
                {firstName ? `, ${firstName}` : ""}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSuggestOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-4 py-2.5 text-sm font-medium hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                Get habit ideas
              </button>
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add habit
              </button>
            </div>
          </header>

          {/* Today + AI review */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="flex flex-col items-center rounded-2xl bg-slate-900 p-6 text-white dark:border dark:border-white/10 lg:col-span-2">
              <div className="w-full">
                <h2 className="text-xl font-semibold">Today</h2>
                <p className="mt-1 text-sm text-white/60">
                  {habits.length === 0
                    ? "Add a habit to fill your ring."
                    : remaining === 0
                    ? "Every habit done. Nice work."
                    : `${remaining} ${remaining === 1 ? "habit" : "habits"} to go`}
                </p>
              </div>

              <div className="my-6">
                <TodayRing habits={ringHabits} />
              </div>

              {habits.length > 0 && (
                <ul className="grid w-full grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {ringHabits.slice(0, 8).map((h) => (
                    <li key={h.id} className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: h.done ? getCategory(h.category).hex : "rgba(255,255,255,0.2)" }}
                        aria-hidden="true"
                      />
                      <span className={`truncate ${h.done ? "text-white" : "text-white/60"}`}>{h.title}</span>
                      {h.done && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-emerald-400" aria-label="done" />}
                    </li>
                  ))}
                  {ringHabits.length > 8 && <li className="text-white/50">+{ringHabits.length - 8} more</li>}
                </ul>
              )}
            </div>

            <div className="lg:col-span-3">
              <AIInsightsCard
                state={insights}
                onRefresh={() => loadInsights(true)}
                onSuggest={() => setSuggestOpen(true)}
              />
            </div>
          </section>

          {/* Natural-language logging */}
          <QuickLog onLogged={refreshProgress} />

          {/* Numbers */}
          <StatStrip items={stats} />

          {/* Week */}
          <WeekChart daily={weekly.dailyStats} categories={weekly.categoryStats} todayStr={todayUTC()} />

          {/* Habits */}
          <section>
            <h2 className="mb-5 text-2xl font-semibold">Your habits</h2>

            {loadingHabits ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200/70 motion-reduce:animate-none dark:bg-white/5" />
                ))}
              </div>
            ) : habits.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-white/15">
                <p className="text-lg font-semibold">No habits yet</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">
                  Start with one small habit you can do in under two minutes.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button onClick={openCreate} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                    Add a habit
                  </button>
                  <button onClick={() => setSuggestOpen(true)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5">
                    Get ideas from AI
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {habits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    streak={streakById.get(String(habit.id))}
                    done={isDone(habit.id)}
                    busy={busyId === habit.id}
                    aiPick={aiPickId !== null && aiPickId !== undefined && String(aiPickId) === String(habit.id) && !isDone(habit.id)}
                    onLog={() => handleLog(habit.id)}
                    onEdit={() => openEdit(habit)}
                    onDelete={() => handleDelete(habit.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

      <HabitFormDialog open={formOpen} onOpenChange={setFormOpen} habit={editingHabit} onSubmit={handleSave} />
      <HabitSuggestionsDialog open={suggestOpen} onOpenChange={setSuggestOpen} onAdded={refreshProgress} />

      {notice && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl dark:bg-white dark:text-slate-900">
          {notice}
        </div>
      )}
    </AppShell>
  );
}

export default Dashboard;
