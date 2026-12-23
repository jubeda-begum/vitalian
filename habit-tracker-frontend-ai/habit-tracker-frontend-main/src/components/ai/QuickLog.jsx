import { useState } from "react";
import { Sparkles, Loader2, Check } from "lucide-react";
import api from "@/services/api";
import { parseQuickLog, aiErrorMessage } from "@/services/aiApi";
import { getCategory } from "@/lib/categories";
import AIFrame from "./AIFrame";

const MOOD_LABELS = { 1: "Bad", 2: "Low", 3: "Okay", 4: "Good", 5: "Great" };

/**
 * Type what you did in plain words. AI proposes which habits to tick off; nothing is
 * saved until you confirm. Saving uses your existing log and mood endpoints.
 */
export default function QuickLog({ onLogged }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState("idle"); // idle | parsing | review | saving | done
  const [proposal, setProposal] = useState(null);
  const [picked, setPicked] = useState(new Set());
  const [withMood, setWithMood] = useState(true);
  const [message, setMessage] = useState("");

  const reset = () => {
    setPhase("idle");
    setProposal(null);
    setPicked(new Set());
    setMessage("");
  };

  const analyse = async (e) => {
    e.preventDefault();
    if (!text.trim() || phase === "parsing") return;
    try {
      setPhase("parsing");
      setMessage("");
      const data = await parseQuickLog(text.trim());
      setProposal(data);
      setPicked(new Set(data.matches.filter((m) => !m.alreadyDoneToday).map((m) => String(m.habitId))));
      setWithMood(true);
      setPhase("review");
    } catch (err) {
      setMessage(aiErrorMessage(err));
      setPhase("idle");
    }
  };

  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const confirm = async () => {
    try {
      setPhase("saving");
      for (const id of picked) await api.post(`/api/habits/${id}/log`);
      if (proposal.mood && withMood) await api.post("/api/habits/mood", { mood: proposal.mood });
      const count = picked.size;
      setText("");
      setProposal(null);
      setPicked(new Set());
      setMessage(count ? `Logged ${count} habit${count > 1 ? "s" : ""}.` : "Mood saved.");
      setPhase("done");
      onLogged?.();
      setTimeout(() => setPhase((p) => (p === "done" ? "idle" : p)), 3500);
    } catch (err) {
      console.error("Quick log save error:", err);
      setMessage("Couldn't save everything. Check your habits and try again.");
      setPhase("review");
    }
  };

  const nothingToSave = picked.size === 0 && !(proposal?.mood && withMood);

  return (
    <AIFrame>
      <div className="p-5">
        <form onSubmit={analyse} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label htmlFor="quick-log" className="flex shrink-0 items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Quick log
          </label>
          <input
            id="quick-log"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            disabled={phase === "parsing" || phase === "saving"}
            placeholder="Tell me what you did, e.g. “walked 30 min, drank 2L water, feeling good”"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-white/10 dark:bg-white/5 dark:placeholder-slate-500"
          />
          <button
            type="submit"
            disabled={!text.trim() || phase === "parsing" || phase === "saving"}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-400 dark:disabled:bg-slate-700"
          >
            {phase === "parsing" ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : null}
            {phase === "parsing" ? "Reading…" : "Review"}
          </button>
        </form>

        {message && phase !== "review" && (
          <p role="status" className={`mt-3 flex items-center gap-2 text-sm ${phase === "done" ? "text-emerald-600 dark:text-emerald-300" : "text-red-500"}`}>
            {phase === "done" && <Check className="h-4 w-4" aria-hidden="true" />}
            {message}
          </p>
        )}

        {(phase === "review" || phase === "saving") && proposal && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5">
            {proposal.summary && <p className="text-sm text-slate-700 dark:text-slate-300">{proposal.summary}</p>}

            {proposal.matches.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {proposal.matches.map((m) => {
                  const cat = getCategory(m.category);
                  const id = String(m.habitId);
                  return (
                    <li key={id}>
                      <label className={`flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-slate-900 ${m.alreadyDoneToday ? "opacity-60" : "cursor-pointer"}`}>
                        <input
                          type="checkbox"
                          checked={picked.has(id)}
                          disabled={m.alreadyDoneToday}
                          onChange={() => toggle(id)}
                          className="h-4 w-4 accent-indigo-600"
                        />
                        <cat.icon className="h-4 w-4 shrink-0" style={{ color: cat.hex }} aria-hidden="true" />
                        <span className="flex-1 font-medium">{m.title}</span>
                        <span className="text-xs text-slate-500">
                          {m.alreadyDoneToday ? "Already done today" : m.evidence}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                None of your habits matched. Try naming the habit, or add it first.
              </p>
            )}

            {proposal.mood && (
              <label className="mt-3 flex cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" checked={withMood} onChange={(e) => setWithMood(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
                Also log mood: <span className="font-medium">{proposal.mood}/5 ({MOOD_LABELS[proposal.mood]})</span>
              </label>
            )}

            {proposal.unmatched.length > 0 && (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Not tracked yet: {proposal.unmatched.join(", ")}
              </p>
            )}

            {message && <p role="alert" className="mt-3 text-sm text-red-500">{message}</p>}

            <div className="mt-4 flex justify-end gap-2">
              <button onClick={reset} disabled={phase === "saving"} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10">
                Cancel
              </button>
              <button
                onClick={confirm}
                disabled={nothingToSave || phase === "saving"}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-400 dark:disabled:bg-slate-700"
              >
                {phase === "saving" ? "Saving…" : "Save to my log"}
              </button>
            </div>
          </div>
        )}
      </div>
    </AIFrame>
  );
}
