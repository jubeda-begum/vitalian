import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import api from "@/services/api";
import AppShell from "@/components/AppShell";
import HabitCard from "@/components/dashboard/HabitCard";
import HabitFormDialog from "@/components/dashboard/HabitFormDialog";
import HabitSuggestionsDialog from "@/components/ai/HabitSuggestionsDialog";
import { CATEGORY_KEYS, CATEGORIES } from "@/lib/categories";

function Habits() {
  const [habits, setHabits] = useState([]);
  const [streaks, setStreaks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const [busyId, setBusyId] = useState(null);
  const [justDone, setJustDone] = useState(new Set());
  const [notice, setNotice] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [suggestOpen, setSuggestOpen] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      setError("");
      const [habitsRes, streaksRes] = await Promise.allSettled([
        api.get("/api/habits"),
        api.get("/api/analytics/streaks"),
      ]);

      if (habitsRes.status === "rejected") {
        const err = habitsRes.reason;
        setError(err?.response?.data?.message || err?.message || "Failed to fetch habits.");
      } else {
        const data = habitsRes.value.data;
        setHabits(Array.isArray(data) ? data : data?.habits || data?.data || []);
      }
      if (streaksRes.status === "fulfilled") setStreaks(streaksRes.value.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // refresh when the user comes back to this tab
  useEffect(() => {
    const onFocus = () => fetchAll();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [fetchAll]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const streakById = useMemo(() => new Map(streaks.map((s) => [String(s.id), s])), [streaks]);
  const isDone = (id) => (streakById.get(String(id))?.currentStreak || 0) > 0 || justDone.has(String(id));

  const handleLog = async (id) => {
    try {
      setBusyId(id);
      await api.post(`/api/habits/${id}/log`);
      setJustDone((prev) => new Set(prev).add(String(id)));
      const res = await api.get("/api/analytics/streaks");
      setStreaks(res.data || []);
    } catch (err) {
      console.error("Log habit error:", err);
      setNotice(err?.response?.data?.error || "Couldn't mark that habit complete. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSave = async (payload) => {
    if (editingHabit?.id) await api.put(`/api/habits/${editingHabit.id}`, payload);
    else await api.post("/api/habits", payload);
    await fetchAll();
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/habits/${id}`);
      await fetchAll();
    } catch (err) {
      console.error("Delete habit error:", err);
      setNotice("Couldn't delete that habit. Please try again.");
    }
  };

  const openCreate = () => {
    setEditingHabit(null);
    setFormOpen(true);
  };

  const shown = filter === "all" ? habits : habits.filter((h) => (h.category || "general") === filter);
  const doneCount = habits.filter((h) => isDone(h.id)).length;

  return (
    <AppShell>
        <div className="mx-auto max-w-6xl space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold md:text-4xl">My Habits</h1>
              {habits.length > 0 && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {doneCount} of {habits.length} done today
                </p>
              )}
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

          {habits.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {["all", ...CATEGORY_KEYS].map((key) => (
                <button
                  key={key}
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                    filter === key
                      ? "border-indigo-500 bg-indigo-500/10 font-medium"
                      : "border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
                  }`}
                >
                  {key === "all" ? "All" : CATEGORIES[key].label}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200/70 motion-reduce:animate-none dark:bg-white/5" />
              ))}
            </div>
          ) : error ? (
            <p role="alert" className="text-red-500">{error}</p>
          ) : habits.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-white/15">
              <p className="text-lg font-semibold">No habits yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-400">
                Start with one small habit you can do in under two minutes.
              </p>
              <button onClick={openCreate} className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                Add a habit
              </button>
            </div>
          ) : shown.length === 0 ? (
            <p className="text-slate-600 dark:text-slate-400">No habits in this category.</p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  streak={streakById.get(String(habit.id))}
                  done={isDone(habit.id)}
                  busy={busyId === habit.id}
                  onLog={() => handleLog(habit.id)}
                  onEdit={() => { setEditingHabit(habit); setFormOpen(true); }}
                  onDelete={() => handleDelete(habit.id)}
                />
              ))}
            </div>
          )}
        </div>

      <HabitFormDialog open={formOpen} onOpenChange={setFormOpen} habit={editingHabit} onSubmit={handleSave} />
      <HabitSuggestionsDialog open={suggestOpen} onOpenChange={setSuggestOpen} onAdded={fetchAll} />

      {notice && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl dark:bg-white dark:text-slate-900">
          {notice}
        </div>
      )}
    </AppShell>
  );
}

export default Habits;
