import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import API from "@/services/api";
import ReminderNotificationService from "@/services/reminderNotificationService";

/**
 * Runs for the whole time you're signed in (it draws nothing except a popup when a reminder fires):
 *  - loads your saved reminders and checks them against the clock
 *  - when one is due: shows a browser notification (if allowed), an on-screen popup,
 *    and adds an entry to the bell so you can see it later
 */
export default function ReminderWatcher() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const service = new ReminderNotificationService();
    window.reminderService = service;

    service.onFire = async (reminder) => {
      const habit = String(reminder.title || "your habit").replace(/^Reminder:\s*/i, "");
      const message = reminder.message || `Time to log ${habit}.`;

      ReminderNotificationService.showNotification(`Time for: ${habit}`, {
        body: message,
        tag: `reminder-${reminder.id}`,
      });
      setToast({ title: `Time for: ${habit}`, message });

      try {
        await API.post("/api/notifications", {
          habit_id: reminder.habit_id || undefined,
          title: `Time for: ${habit}`,
          message,
          is_recurring: false,
        });
        window.dispatchEvent(new Event("notifications:changed"));
      } catch (err) {
        console.error("Could not save the notification:", err?.response?.data || err.message);
      }
    };

    const load = async () => {
      try {
        const res = await API.get("/api/notifications");
        service.setReminders((res.data || []).filter((n) => n.is_recurring));
      } catch (err) {
        console.error("Could not load reminders:", err?.message);
      }
    };

    load();
    service.startReminderCheck();
    const poll = setInterval(load, 5 * 60 * 1000);
    window.addEventListener("notifications:changed", load);

    return () => {
      clearInterval(poll);
      window.removeEventListener("notifications:changed", load);
      service.stopReminderCheck();
      if (window.reminderService === service) delete window.reminderService;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 10000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      role="status"
      className="fixed right-4 top-20 z-[70] flex w-80 max-w-[calc(100vw-2rem)] items-start gap-3 rounded-2xl border border-amber-300/50 bg-white p-4 shadow-2xl dark:border-amber-400/30 dark:bg-slate-900"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-500">
        <Bell className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900 dark:text-white">{toast.title}</p>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{toast.message}</p>
      </div>
      <button
        onClick={() => setToast(null)}
        aria-label="Dismiss"
        className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}