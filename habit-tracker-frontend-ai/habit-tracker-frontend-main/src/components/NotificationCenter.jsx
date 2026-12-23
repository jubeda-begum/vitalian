import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Bell, X, CheckCheck } from "lucide-react";
import API from "../services/api";

const DAY_ORDER = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const fmtTime = (t) => {
  const s = String(t || "").slice(0, 5);
  const [h, m] = s.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return s;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

const cleanTitle = (t) => String(t || "").replace(/^Reminder:\s*/i, "");

function NotificationCenter() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const location = useLocation();

  const load = useCallback(async () => {
    try {
      const res = await API.get("/api/notifications");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    window.addEventListener("notifications:changed", load);
    return () => {
      clearInterval(interval);
      window.removeEventListener("notifications:changed", load);
    };
  }, [load]);

  // close on navigation, outside click and Escape
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const alerts = useMemo(() => items.filter((n) => !n.is_recurring), [items]);
  const unread = alerts.filter((n) => !n.is_read).length;

  // one line per habit + time, listing the days
  const reminders = useMemo(() => {
    const groups = new Map();
    items
      .filter((n) => n.is_recurring)
      .forEach((n) => {
        const key = `${n.habit_id}|${String(n.notification_time || "").slice(0, 5)}`;
        const g = groups.get(key) || { key, title: cleanTitle(n.title), time: n.notification_time, days: [], ids: [] };
        g.days.push(String(n.notification_day || "").slice(0, 3).toUpperCase());
        g.ids.push(n.id);
        groups.set(key, g);
      });
    return [...groups.values()];
  }, [items]);

  const markRead = async (id) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    try {
      await API.put(`/api/notifications/${id}/read`);
    } catch (e) {
      console.error("Error marking notification as read:", e);
    }
  };

  const markAllRead = async () => {
    const ids = alerts.filter((n) => !n.is_read).map((n) => n.id);
    setItems((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, is_read: true } : n)));
    await Promise.allSettled(ids.map((id) => API.put(`/api/notifications/${id}/read`)));
  };

  const clearAlerts = async () => {
    const ids = alerts.map((n) => n.id);
    setItems((prev) => prev.filter((n) => n.is_recurring));
    await Promise.allSettled(ids.map((id) => API.delete(`/api/notifications/${id}`)));
  };

  const remove = async (ids) => {
    setItems((prev) => prev.filter((n) => !ids.includes(n.id)));
    await Promise.allSettled(ids.map((id) => API.delete(`/api/notifications/${id}`)));
  };

  const sendTest = () => {
    window.reminderService?.onFire?.({
      id: "test",
      title: "Reminder: Test notification",
      message: "If you can see this, reminders are working.",
    });
    setOpen(false);
  };

  return (
    <div className="relative" ref={wrapRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        className="relative rounded-lg p-2 text-amber-500 transition hover:bg-slate-100 dark:hover:bg-white/10"
      >
        <Bell className="h-6 w-6" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-xs font-bold text-slate-900">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 max-h-[28rem] w-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-white/10">
            <h3 className="font-semibold">Notifications</h3>
            <div className="flex items-center gap-3">
              {unread > 0 && (
                <button onClick={markAllRead} className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300">
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark all read
                </button>
              )}
              {alerts.length > 0 && (
                <button onClick={clearAlerts} className="text-xs font-medium text-red-600 hover:underline dark:text-red-300">
                  Clear all
                </button>
              )}
            </div>
          </div>

          <section className="px-4 py-3">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Alerts</h4>
            {alerts.length === 0 ? (
              <p className="py-3 text-sm text-slate-600 dark:text-slate-400">No alerts yet. They appear here when a reminder goes off.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {alerts.slice(0, 20).map((n) => (
                  <li
                    key={n.id}
                    onClick={() => !n.is_read && markRead(n.id)}
                    className={`flex cursor-pointer items-start justify-between gap-2 rounded-xl border-l-4 p-3 ${
                      n.is_read
                        ? "border-slate-300 bg-slate-50 opacity-70 dark:border-white/20 dark:bg-white/5"
                        : "border-amber-400 bg-amber-400/10"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{n.title}</p>
                      <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{n.message}</p>
                      <p className="mt-1 text-xs text-slate-500">{new Date(n.created_at).toLocaleString()}</p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        remove([n.id]);
                      }}
                      aria-label="Delete notification"
                      className="rounded-lg p-1 text-slate-500 hover:bg-red-500/10 hover:text-red-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border-t border-slate-200 px-4 py-3 dark:border-white/10">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Scheduled reminders</h4>
            {reminders.length === 0 ? (
              <p className="py-3 text-sm text-slate-600 dark:text-slate-400">
                None yet. Open a habit and tap the bell on its card to set one.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {reminders.map((g) => (
                  <li key={g.key} className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{g.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {fmtTime(g.time)} · {[...new Set(g.days)].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b)).join(", ")}
                      </p>
                    </div>
                    <button
                      onClick={() => remove(g.ids)}
                      aria-label={`Delete reminder for ${g.title}`}
                      className="rounded-lg p-1 text-slate-500 hover:bg-red-500/10 hover:text-red-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="border-t border-slate-200 px-4 py-3 dark:border-white/10">
            <button onClick={sendTest} className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-300">
              Send a test notification
            </button>
            {typeof Notification !== "undefined" && Notification.permission !== "granted" && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Browser pop-ups are off. Turn them on in Settings, or you'll only see alerts inside the app.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationCenter;