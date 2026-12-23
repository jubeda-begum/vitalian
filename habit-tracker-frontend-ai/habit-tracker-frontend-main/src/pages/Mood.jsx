import { useEffect, useMemo, useState } from "react";
import api from "@/services/api";
import { Smile, Meh, Frown, Sun, Calendar } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import AppShell from "@/components/AppShell";
import MoodInsight from "@/components/MoodInsight";

const moods = [
  { value: 5, label: "Great", icon: <Sun className="w-5 h-5" />, color: "text-emerald-300" },
  { value: 4, label: "Good", icon: <Smile className="w-5 h-5" />, color: "text-emerald-200" },
  { value: 3, label: "Okay", icon: <Meh className="w-5 h-5" />, color: "text-amber-200" },
  { value: 2, label: "Low", icon: <Frown className="w-5 h-5" />, color: "text-orange-200" },
  { value: 1, label: "Bad", icon: <Frown className="w-5 h-5" />, color: "text-red-300" },
];

const toDateStr = (d) => {
  try {
    return new Date(d).toISOString().slice(0, 10);
  } catch {
    return "";
  }
};

function Mood() {
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(4);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/api/habits/mood");
      const data = res.data || [];
      setHistory(data);
    } catch (err) {
      console.error("Mood history error:", err);
      setError("Failed to load mood history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const todayStr = toDateStr(new Date());
  const todayMood = useMemo(() => {
    // if several moods were saved today, the latest one counts
    const todays = history.filter((m) => toDateStr(m.date) === todayStr);
    const today = todays[todays.length - 1];
    if (!today) return null;
    const val = Number(today.mood);
    return Number.isFinite(val) ? val : null;
  }, [history, todayStr]);

  const chartData = useMemo(() => {
    // one point per day: the last mood saved that day
    const byDay = new Map();
    history.forEach((m) => {
      const date = toDateStr(m.date);
      const mood = Number(m.mood);
      if (date && Number.isFinite(mood)) byDay.set(date, mood);
    });
    return [...byDay.entries()]
      .map(([date, mood]) => ({ date, mood }))
      .sort((a, b) => (a.date > b.date ? 1 : -1))
      .slice(-14);
  }, [history]);

  const saveMood = async () => {
    try {
      setSaving(true);
      await api.post("/api/habits/mood", { mood: selected });
      await fetchHistory();
    } catch (err) {
      console.error("Save mood error:", err);
      setError("Failed to save mood.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto">
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-bold">Mood Tracker</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            Log how you feel each day and spot patterns alongside your habits.
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/15 border border-red-500/30 rounded-xl p-4 text-red-200 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Today
                </p>
                <p className="text-lg font-bold mt-1">
                  {todayMood ? `Already logged: ${todayMood}/5` : "Not logged yet"}
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-5 gap-3">
              {moods.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setSelected(m.value)}
                  className={`rounded-xl border px-4 py-3 text-left transition ${
                    selected === m.value
                      ? "border-indigo-400 bg-indigo-500/15"
                      : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10"
                  }`}
                >
                  <div className={`flex items-center gap-2 ${m.color}`}>
                    {m.icon}
                    <span className="font-semibold">{m.value}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                    {m.label}
                  </p>
                </button>
              ))}
            </div>

            <button
              onClick={saveMood}
              disabled={saving}
              className="mt-6 w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-700 py-3 rounded-xl font-semibold transition"
            >
              {saving ? "Saving..." : "Save today's mood"}
            </button>
          </div>

          <div className="bg-white/70 dark:bg-white/5 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-6">
            <p className="text-sm text-slate-600 dark:text-slate-400">Last 14 days</p>
            <h2 className="text-xl font-bold mt-1">Mood trend</h2>

            <div className="mt-6 h-64">
              {loading ? (
                <div className="h-full flex items-center justify-center text-slate-300">
                  Loading chart...
                </div>
              ) : chartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-600 dark:text-slate-400 text-sm">
                  No mood logs yet. Log today to start tracking.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                      tickFormatter={(d) =>
                        new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                      }
                    />
                    <YAxis
                      domain={[1, 5]}
                      ticks={[1, 2, 3, 4, 5]}
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(15, 23, 42, 0.9)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 12,
                      }}
                      labelFormatter={(d) => `Date: ${d}`}
                      formatter={(v) => [`${v}/5`, "Mood"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="mood"
                      stroke="#818cf8"
                      strokeWidth={3}
                      dot={{ r: 3, fill: "#818cf8" }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
        <MoodInsight refreshKey={history.length} />
      </div>
    </AppShell>
  );
}

export default Mood;

