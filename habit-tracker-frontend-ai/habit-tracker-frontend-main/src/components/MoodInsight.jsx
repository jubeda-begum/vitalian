import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import api from "@/services/api";

const label = (v) => (v >= 4.5 ? "Great" : v >= 3.5 ? "Good" : v >= 2.5 ? "Okay" : v >= 1.5 ? "Low" : "Bad");

/** How your mood relates to your habits. Calculated from your own logs (no AI call, so it's free). */
export default function MoodInsight({ refreshKey }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get("/api/ai/mood-summary")
      .then((res) => alive && setData(res.data))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  if (failed || !data) return null;
  const { mood, habits } = data;
  const link = mood.moodLink;
  const diff = link ? Math.round((link.avgMoodOnActiveDays - link.avgMoodOnQuietDays) * 10) / 10 : null;

  return (
    <section className="mt-6 rounded-2xl bg-gradient-to-br from-indigo-400/70 via-fuchsia-400/40 to-sky-400/70 p-px">
      <div className="rounded-[15px] bg-white p-6 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <Sparkles className="h-5 w-5 text-indigo-500" aria-hidden="true" />
          Habits and mood
        </h2>

        <dl className="mt-4 grid grid-cols-2 gap-4 sm:max-w-md">
          <div>
            <dt className="text-sm text-slate-600 dark:text-slate-400">Last 7 days</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              {mood.avgLast7 ?? "–"}
              {mood.avgLast7 && <span className="ml-1 text-sm font-normal text-slate-500">{label(mood.avgLast7)}</span>}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600 dark:text-slate-400">Last 30 days</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              {mood.avgLast30 ?? "–"}
              {mood.avgLast30 && <span className="ml-1 text-sm font-normal text-slate-500">{label(mood.avgLast30)}</span>}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {link
            ? diff > 0
              ? `On days you complete at least half of your habits, your mood averages ${link.avgMoodOnActiveDays}, compared with ${link.avgMoodOnQuietDays} on quieter days. That's ${diff} points higher.`
              : diff < 0
              ? `Your mood has been a little lower on days with more habits done (${link.avgMoodOnActiveDays} vs ${link.avgMoodOnQuietDays}). Habits may be taking effort, so keep them small and kind to yourself.`
              : `Your mood looks about the same on busy and quiet habit days (${link.avgMoodOnActiveDays}).`
            : habits === 0
            ? "Add a few habits and log your mood for a week to see how the two connect."
            : mood.entriesLast30 < 6
            ? `Log your mood on a few more days (${mood.entriesLast30} so far) and this will show how your habits and mood connect.`
            : "Complete habits on more days to compare how you feel on busy and quiet days."}
        </p>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          This shows a pattern in your own data, not a cause, and it is not medical advice.
        </p>
      </div>
    </section>
  );
}
