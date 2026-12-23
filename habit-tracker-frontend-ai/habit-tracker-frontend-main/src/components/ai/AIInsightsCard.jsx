import { Sparkles, RefreshCw, CheckCircle2, AlertCircle, Lightbulb, MessageCircle, Plus } from "lucide-react";
import AIFrame from "./AIFrame";
import { openCoach } from "@/services/aiApi";

function Skeleton() {
  return (
    <div className="space-y-3 p-6" aria-busy="true" aria-label="Generating insights">
      <div className="h-6 w-2/3 animate-pulse rounded bg-slate-200 motion-reduce:animate-none dark:bg-white/10" />
      <div className="h-4 w-full animate-pulse rounded bg-slate-200 motion-reduce:animate-none dark:bg-white/10" />
      <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200 motion-reduce:animate-none dark:bg-white/10" />
      <div className="grid grid-cols-2 gap-3 pt-3">
        <div className="h-16 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none dark:bg-white/5" />
        <div className="h-16 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none dark:bg-white/5" />
      </div>
    </div>
  );
}

export default function AIInsightsCard({ state, onRefresh, onSuggest }) {
  // state: { status: "loading" | "ready" | "empty" | "error", ai, error, refreshing }
  const { status, ai, error, refreshing } = state;

  return (
    <AIFrame className="h-full">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-6 pt-5">
          <p className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Your week, reviewed by AI
          </p>
          {status !== "loading" && status !== "empty" && (
            <button
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh insights"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-white/10"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`} />
            </button>
          )}
        </div>

        {status === "loading" && <Skeleton />}

        {status === "empty" && (
          <div className="flex flex-1 flex-col items-start justify-center gap-3 p-6">
            <h2 className="text-2xl font-semibold">Add a habit to get your first review</h2>
            <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
              Once you've logged a few days, AI will point out what's working and what to adjust. Not sure what to
              start with? Tell it a goal and it will suggest habits.
            </p>
            <button
              onClick={onSuggest}
              className="mt-1 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Suggest habits for my goal
            </button>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-1 flex-col items-start justify-center gap-3 p-6">
            <h2 className="text-xl font-semibold">Insights aren't available right now</h2>
            <p role="alert" className="text-sm text-slate-600 dark:text-slate-400">{error}</p>
            <button
              onClick={onRefresh}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
            >
              Try again
            </button>
          </div>
        )}

        {status === "ready" && ai && (
          <div className="flex flex-1 flex-col px-6 pb-6 pt-3">
            <h2 className="text-2xl font-semibold leading-snug">{ai.headline}</h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-slate-600 dark:text-slate-300">{ai.summary}</p>

            {(ai.wins.length > 0 || ai.watchouts.length > 0) && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ai.wins.length > 0 && (
                  <ul className="space-y-2 rounded-xl bg-emerald-500/10 p-3.5">
                    {ai.wins.map((w) => (
                      <li key={w} className="flex gap-2 text-sm">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {ai.watchouts.length > 0 && (
                  <ul className="space-y-2 rounded-xl bg-amber-500/10 p-3.5">
                    {ai.watchouts.map((w) => (
                      <li key={w} className="flex gap-2 text-sm">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {ai.tip && (
              <p className="mt-4 flex gap-2 text-sm">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
                <span>
                  <span className="font-medium">Today: </span>
                  {ai.tip}
                </span>
              </p>
            )}

            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
              {ai.nudge && <p className="font-serif text-sm italic text-slate-500 dark:text-slate-400">{ai.nudge}</p>}
              <button
                onClick={() => openCoach("Give me a simple plan for today based on my progress.")}
                className="ml-auto inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Plan my day
              </button>
            </div>
          </div>
        )}
      </div>
    </AIFrame>
  );
}
