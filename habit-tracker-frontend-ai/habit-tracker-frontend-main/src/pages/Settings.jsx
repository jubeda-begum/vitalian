import { useMemo, useState } from "react";
import api from "@/services/api";
import { useTheme } from "@/context/ThemeContext";
import { Download, Share2, Bell, Moon, Sun } from "lucide-react";
import AppShell from "@/components/AppShell";

function downloadText(filename, text, mime = "text/plain") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toCSVRow(values) {
  return values
    .map((v) => {
      const s = v === null || v === undefined ? "" : String(v);
      const escaped = s.replace(/"/g, '""');
      return `"${escaped}"`;
    })
    .join(",");
}

async function exportCSV() {
  const [habitsRes, streaksRes, weeklyRes, moodsRes, analyticsRes] =
    await Promise.all([
      api.get("/api/habits"),
      api.get("/api/analytics/streaks"),
      api.get("/api/analytics/weekly"),
      api.get("/api/habits/mood"),
      api.get("/api/analytics"),
    ]);

  const habits = habitsRes.data || [];
  const streaks = streaksRes.data || [];
  const weekly = weeklyRes.data || {};
  const moods = moodsRes.data || [];
  const analytics = analyticsRes.data || {};

  const sections = [];

  sections.push("SUMMARY");
  sections.push(toCSVRow(["wellnessScore", analytics.wellnessScore ?? 0]));
  sections.push(toCSVRow(["totalHabits", analytics.totalHabits ?? habits.length]));
  sections.push(toCSVRow(["totalLogs", analytics.totalLogs ?? 0]));
  sections.push("");

  sections.push("HABITS");
  sections.push(toCSVRow(["id", "title", "category", "frequency", "description"]));
  habits.forEach((h) => {
    sections.push(
      toCSVRow([h.id, h.title || h.name, h.category, h.frequency, h.description])
    );
  });
  sections.push("");

  sections.push("STREAKS");
  sections.push(toCSVRow(["habit_id", "title", "currentStreak", "maxStreak"]));
  streaks.forEach((s) => {
    sections.push(toCSVRow([s.id, s.title, s.currentStreak, s.maxStreak]));
  });
  sections.push("");

  sections.push("WEEKLY_DAILY_STATS");
  sections.push(toCSVRow(["date", "completed", "total", "completionRate"]));
  (weekly.dailyStats || []).forEach((d) => {
    sections.push(toCSVRow([d.date, d.completed, d.total, d.completionRate]));
  });
  sections.push("");

  sections.push("MOODS");
  sections.push(toCSVRow(["date", "mood"]));
  moods.forEach((m) => {
    sections.push(toCSVRow([m.date, m.mood]));
  });

  return sections.join("\n");
}

function Settings() {
  const { theme, setTheme } = useTheme();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const themeLabel = useMemo(() => (theme === "dark" ? "Dark" : "Light"), [theme]);

  const requestNotifications = async () => {
    try {
      setMessage("");
      if (!("Notification" in window)) {
        setMessage("This browser does not support notifications.");
        return;
      }
      const perm = await Notification.requestPermission();
      setMessage(
        perm === "granted"
          ? "Notifications enabled."
          : "Notifications permission not granted."
      );
    } catch {
      setMessage("Failed to request notifications permission.");
    }
  };

  const handleExport = async () => {
    try {
      setBusy(true);
      setMessage("");
      const csv = await exportCSV();
      downloadText("healthyhabits_export.csv", csv, "text/csv");
      setMessage("Exported CSV successfully.");
    } catch (err) {
      console.error("Export error:", err);
      setMessage("Export failed. Make sure the backend is running.");
    } finally {
      setBusy(false);
    }
  };

  const handleShareMilestone = async () => {
    try {
      setBusy(true);
      setMessage("");
      const streaksRes = await api.get("/api/analytics/streaks");
      const streaks = streaksRes.data || [];
      const best = [...streaks].sort((a, b) => (b.maxStreak || 0) - (a.maxStreak || 0))[0];
      const text = best
        ? `Milestone: I hit a ${best.maxStreak || 0}-day streak on "${best.title}" in HealthyHabits!`
        : "Milestone: Building habits with HealthyHabits!";

      if (navigator.share) {
        await navigator.share({ title: "HealthyHabits Milestone", text });
        setMessage("Shared successfully.");
      } else {
        await navigator.clipboard.writeText(text);
        setMessage("Milestone copied to clipboard.");
      }
    } catch (err) {
      console.error("Share error:", err);
      setMessage("Sharing failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto">
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-bold">Settings</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            Personalize your experience and manage exports.
          </p>
        </div>

        {message && (
          <div className="mb-6 bg-white/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-4 text-sm text-slate-800 dark:text-slate-200">
            {message}
          </div>
        )}

        <div className="space-y-8">
          {/* Theme */}
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-2">Theme</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Switch between light and dark mode. (Saved on this device.)
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setTheme("dark")}
                className={`px-4 py-2 rounded-xl border transition flex items-center gap-2 ${
                  theme === "dark"
                    ? "border-indigo-400 bg-indigo-500/15"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <Moon className="w-4 h-4" />
                Dark
              </button>
              <button
                onClick={() => setTheme("light")}
                className={`px-4 py-2 rounded-xl border transition flex items-center gap-2 ${
                  theme === "light"
                    ? "border-indigo-400 bg-indigo-500/15"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <Sun className="w-4 h-4" />
                Light
              </button>
              <span className="text-slate-400 text-sm ml-2">
                Current:{" "}
                <span className="text-slate-900 dark:text-white font-semibold">
                  {themeLabel}
                </span>
              </span>
            </div>
          </div>

          {/* Notifications */}
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-2">Notifications</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Enable browser notifications for reminders and important updates.
            </p>
            <button
              onClick={requestNotifications}
              className="mt-5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-semibold transition inline-flex items-center gap-2"
            >
              <Bell className="w-4 h-4" />
              Enable notifications
            </button>
          </div>

          {/* Export + Share */}
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-2">Data</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Export your habit data or share milestones.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={handleExport}
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 font-semibold transition inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-white/70 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 font-semibold transition"
              >
                Print / Save as PDF
              </button>
              <button
                onClick={handleShareMilestone}
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-700 font-semibold transition inline-flex items-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                Share milestone
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default Settings;

