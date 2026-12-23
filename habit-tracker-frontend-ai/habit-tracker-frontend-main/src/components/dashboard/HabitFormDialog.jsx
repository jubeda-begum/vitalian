import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/categories";

const EMPTY = { title: "", category: "general", frequency: "daily", description: "" };

const field =
  "mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder-slate-500";

/** One dialog for both creating and editing a habit. */
export default function HabitFormDialog({ open, onOpenChange, habit, onSubmit }) {
  const editing = Boolean(habit?.id);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      habit
        ? {
            title: habit.title || "",
            category: habit.category || "general",
            frequency: habit.frequency || "daily",
            description: habit.description || "",
          }
        : EMPTY
    );
  }, [open, habit]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      setSaving(true);
      setError("");
      await onSubmit({
        title: form.title.trim(),
        category: form.category,
        frequency: form.frequency,
        description: form.description.trim() || null,
      });
      onOpenChange(false);
    } catch (err) {
      console.error("Save habit error:", err);
      setError("Couldn't save the habit. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/60" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[61] max-h-[90vh] w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-white/10 dark:bg-slate-900 dark:text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-xl font-semibold">{editing ? "Edit habit" : "New habit"}</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Keep it small and specific, something you can finish in a few minutes.
              </Dialog.Description>
            </div>
            <Dialog.Close className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-5">
            <div>
              <label htmlFor="habit-title" className="text-sm font-medium">Name</label>
              <input
                id="habit-title"
                autoFocus
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Drink 8 glasses of water"
                className={field}
              />
            </div>

            <fieldset>
              <legend className="text-sm font-medium">Category</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {CATEGORY_KEYS.map((key) => {
                  const cat = CATEGORIES[key];
                  const active = form.category === key;
                  return (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={active}
                      onClick={() => setForm((p) => ({ ...p, category: key }))}
                      className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition ${
                        active
                          ? "border-indigo-500 bg-indigo-500/10 font-medium"
                          : "border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
                      }`}
                    >
                      <cat.icon className="h-4 w-4" style={{ color: cat.hex }} aria-hidden="true" />
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-medium">How often</legend>
              <div className="mt-2 inline-flex rounded-xl border border-slate-200 p-1 dark:border-white/10">
                {["daily", "weekly"].map((f) => (
                  <button
                    type="button"
                    key={f}
                    aria-pressed={form.frequency === f}
                    onClick={() => setForm((p) => ({ ...p, frequency: f }))}
                    className={`rounded-lg px-4 py-1.5 text-sm capitalize transition ${
                      form.frequency === f
                        ? "bg-indigo-600 font-medium text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="habit-desc" className="text-sm font-medium">
                Details <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <textarea
                id="habit-desc"
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="e.g. One glass before each meal"
                className={field}
              />
            </div>

            {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

            <div className="flex justify-end gap-3 pt-1">
              <Dialog.Close className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5">
                Cancel
              </Dialog.Close>
              <button
                type="submit"
                disabled={saving || !form.title.trim()}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:bg-slate-400 dark:disabled:bg-slate-700"
              >
                {saving ? "Saving…" : editing ? "Save changes" : "Create habit"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
