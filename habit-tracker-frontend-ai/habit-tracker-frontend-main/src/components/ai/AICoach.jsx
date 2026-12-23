import { useContext, useEffect, useRef, useState, useCallback } from "react";
import { Sparkles, X, Send, Trash2 } from "lucide-react";
import { AuthContext } from "@/context/AuthContext";
import { askCoach, aiErrorMessage } from "@/services/aiApi";

const STARTERS = [
  "How am I doing this week?",
  "Which habit should I focus on today?",
  "Why might I be missing my weakest habit?",
];

/** Floating chat available on every page once you're signed in. */
export default function AICoach() {
  const { user } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]); // { role, content, error? }
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const send = useCallback(async (text) => {
    const message = text.trim();
    if (!message || sending) return;

    const history = messagesRef.current
      .filter((m) => !m.error)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setInput("");
    setSending(true);
    try {
      const data = await askCoach(message, history);
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: "assistant", content: aiErrorMessage(err), error: true }]);
    } finally {
      setSending(false);
    }
  }, [sending]);

  // other parts of the app can open the coach (optionally with a question)
  useEffect(() => {
    const onOpen = (e) => {
      setOpen(true);
      const prompt = e.detail?.prompt;
      if (prompt) send(prompt);
    };
    window.addEventListener("ai-coach:open", onOpen);
    return () => window.removeEventListener("ai-coach:open", onOpen);
  }, [send]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, sending, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!user?.token) return null;

  return (
    <>
      {open && (
        <section
          aria-label="AI habit coach"
          className="fixed inset-x-3 bottom-24 z-40 flex h-[32rem] max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-white/10 dark:bg-slate-900 dark:text-white sm:inset-x-auto sm:right-6 sm:w-96"
        >
          <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-white/10">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">Habit coach</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Knows your habits and mood logs</p>
              </div>
            </div>
            <div className="flex items-center">
              {messages.length > 0 && (
                <button onClick={() => setMessages([])} aria-label="Clear conversation" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button onClick={() => setOpen(false)} aria-label="Close coach" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {messages.length === 0 && (
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Ask about your progress, streaks or how to stay consistent. Answers use your real data.
                </p>
                <div className="mt-3 flex flex-col items-start gap-2">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-left text-sm hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "rounded-br-md bg-indigo-600 text-white"
                      : m.error
                      ? "rounded-bl-md bg-red-500/10 text-red-600 dark:text-red-300"
                      : "rounded-bl-md bg-slate-100 dark:bg-white/10"
                  }`}
                >
                  {m.content}
                </p>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start" aria-label="Coach is typing">
                <div className="flex gap-1 rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3 dark:bg-white/10">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 motion-reduce:animate-none" style={{ animationDelay: `${d * 120}ms` }} />
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-white/10"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={800}
              placeholder="Ask your coach…"
              aria-label="Message to your coach"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-white/10 dark:bg-white/5"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-400 dark:disabled:bg-slate-700"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close AI coach" : "Open AI coach"}
        aria-expanded={open}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30 transition hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100"
      >
        {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
      </button>
    </>
  );
}
