import { useState } from "react";
import { Check, Flame, Pencil, Trash2, Bell, Sparkles } from "lucide-react";
import { getCategory } from "@/lib/categories";
import HabitReminder from "@/components/HabitReminder";

export default function HabitCard({ habit, streak, done, busy, aiPick, onLog, onEdit, onDelete }) {
  const cat = getCategory(habit.category);
  const [confirming, setConfirming] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const current = streak?.currentStreak || 0;
  const best = streak?.maxStreak || 0;

  return (
    <article
      className={`flex flex-col rounded-2xl border bg-white/80 p-5 dark:bg-white/5 ${
        aiPick
          ? "border-indigo-400/60 ring-1 ring-indigo-400/30"
          : "border-slate-200 dark:border-white/10"
      }`}
    >
      {aiPick && (
        <p className="mb-3 flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          AI pick for today
        </p>
      )}

      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cat.tint}`}>
          <cat.icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold" title={habit.title}>{habit.title}</h3>
          <p className="mt-0.5 text-xs capitalize text-slate-500 dark:text-slate-400">
            {cat.label} · {habit.frequency || "daily"}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <button
            onClick={() => setShowReminder((v) => !v)}
            aria-label={`Reminders for ${habit.title}`}
            aria-expanded={showReminder}
            className={`rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/10 ${showReminder ? "text-indigo-500" : "text-slate-500"}`}
          >
            <Bell className="h-4 w-4" />
          </button>
          <button
            onClick={onEdit}
            aria-label={`Edit ${habit.title}`}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-white/10"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>
      </div>

      {habit.description && (
        <p className="mt-3 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{habit.description}</p>
      )}

      <p className="mt-4 flex items-center gap-2 text-sm">
        <Flame className={`h-4 w-4 ${current > 0 ? "text-orange-500" : "text-slate-400"}`} aria-hidden="true" />
        <span className="font-medium tabular-nums">{current}</span>
        <span className="text-slate-600 dark:text-slate-400">day streak</span>
        <span className="text-slate-400">·</span>
        <span className="text-slate-600 dark:text-slate-400">best {best}</span>
      </p>

      {showReminder && (
        <div className="mt-3">
          <HabitReminder habitId={habit.id} habitTitle={habit.title} enabled={true} />
        </div>
      )}

      <div className="mt-auto flex items-center gap-2 pt-5">
        <button
          onClick={onLog}
          disabled={done || busy}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
            done
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
          }`}
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {done ? "Done today" : busy ? "Saving…" : "Mark complete"}
        </button>

        {confirming ? (
          <div className="flex items-center gap-1">
            <button
              onClick={() => { setConfirming(false); onDelete(); }}
              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Delete
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
            >
              Keep
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            aria-label={`Delete ${habit.title}`}
            className="rounded-lg p-2.5 text-slate-500 hover:bg-red-500/10 hover:text-red-500"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}
