import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Sparkles, X, Loader2, Plus, Check } from "lucide-react";
import api from "@/services/api";
import { suggestHabits, aiErrorMessage } from "@/services/aiApi";
import { getCategory } from "@/lib/categories";

const GOALS = ["Sleep better", "Have more energy", "Reduce stress", "Eat healthier", "Get fitter"];

export default function HabitSuggestionsDialog({ open, onOpenChange, onAdded }) {
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [items, setItems] = useState(null);
  const [adding, setAdding] = useState(null);
  const [added, setAdded] = useState(new Set());

  const run = async (g) => {
    const value = (g ?? goal).trim();
    if (!value) return;
    try {
      setLoading(true);
      setError("");
      setItems(null);
      const data = await suggestHabits(value);
      setItems(data.suggestions || []);
    } catch (err) {
      setError(aiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const add = async (s) => {
    try {
      setAdding(s.title);
      await api.post("/api/habits", {
        title: s.title,
        category: s.category,
        frequency: s.frequency,
        description: s.description || null,
      });
      setAdded((prev) => new Set(prev).add(s.title));
      onAdded?.();
    } catch (err) {
      console.error("Add suggested habit error:", err);
      setError("Couldn't add that habit. Please try again.");
    } finally {
      setAdding(null);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/60" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[61] max-h-[90vh] w-[92vw] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-white/10 dark:bg-slate-900 dark:text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="flex items-center gap-2 text-xl font-semibold">
                <Sparkles className="h-5 w-5 text-indigo-500" aria-hidden="true" />
                Habit ideas for your goal
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Say what you want to improve and add the habits you like.
              </Dialog.Description>
            </div>
            <Dialog.Close className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); run(); }}
            className="mt-5 flex gap-2"
          >
            <input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              maxLength={300}
              aria-label="Your goal"
              placeholder="e.g. fall asleep faster"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-white/10 dark:bg-white/5"
            />
            <button
              type="submit"
              disabled={!goal.trim() || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-400 dark:disabled:bg-slate-700"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
              Suggest
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2">
            {GOALS.map((g) => (
              <button
                key={g}
                onClick={() => { setGoal(g); run(g); }}
                disabled={loading}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
              >
                {g}
              </button>
            ))}
          </div>

          {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}

          {items && items.length === 0 && (
            <p className="mt-5 text-sm text-slate-600 dark:text-slate-400">
              No new ideas this time, you may already have these covered. Try a more specific goal.
            </p>
          )}

          {items && items.length > 0 && (
            <ul className="mt-5 space-y-3">
              {items.map((s) => {
                const cat = getCategory(s.category);
                const isAdded = added.has(s.title);
                return (
                  <li key={s.title} className="flex gap-3 rounded-xl border border-slate-200 p-4 dark:border-white/10">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${cat.tint}`}>
                      <cat.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{s.title}</p>
                      <p className="mt-0.5 text-xs capitalize text-slate-500">{cat.label} · {s.frequency}</p>
                      {s.description && <p className="mt-2 text-sm">{s.description}</p>}
                      {s.why && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{s.why}</p>}
                    </div>
                    <button
                      onClick={() => add(s)}
                      disabled={isAdded || adding === s.title}
                      className={`inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-lg px-3 text-sm font-medium ${
                        isAdded
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
                      }`}
                    >
                      {isAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      {isAdded ? "Added" : "Add"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
