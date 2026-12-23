// Checks saved reminders against the clock and fires them. One instance runs for the whole app
// (started by <ReminderRunner />), so reminders keep working after a page refresh.

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const STORE_KEY = "vitalis:firedReminders";

export const normTime = (t) => String(t || "").slice(0, 5); // "08:00:00" -> "08:00"

const toMinutes = (t) => {
  const [h, m] = normTime(t).split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

export const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * A reminder is due if today is one of its days and its time passed within the last few minutes.
 * The small grace window matters: browsers slow down timers in background tabs, so waiting for the
 * exact minute would often miss it.
 */
export function isDue(reminder, now = new Date(), graceMinutes = 3) {
  if (!reminder?.is_recurring) return false;
  const day = String(reminder.notification_day || "").slice(0, 3).toUpperCase();
  if (day !== DAYS[now.getDay()]) return false;
  const target = toMinutes(reminder.notification_time);
  if (target === null) return false;
  const diff = now.getHours() * 60 + now.getMinutes() - target;
  return diff >= 0 && diff <= graceMinutes;
}

class ReminderNotificationService {
  constructor() {
    this.checkInterval = null;
    this.isRunning = false;
    this.reminders = [];
    this.onFire = null; // set by <ReminderRunner />
    this.fired = this.loadFired();
  }

  loadFired() {
    try {
      const today = dayKey(new Date());
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      return new Set(saved.filter((k) => k.endsWith(`@${today}`)));
    } catch {
      return new Set();
    }
  }

  saveFired() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify([...this.fired]));
    } catch {
      /* storage unavailable: reminders may repeat after a refresh, nothing else */
    }
  }

  static async requestPermission() {
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission !== "denied") {
      return (await Notification.requestPermission()) === "granted";
    }
    return false;
  }

  static showNotification(title, options = {}) {
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        return new Notification(title, options);
      } catch {
        return null;
      }
    }
    return null;
  }

  startReminderCheck(reminders) {
    if (reminders) this.reminders = reminders;
    if (this.isRunning) return;
    this.isRunning = true;
    this.checkReminders();
    this.checkInterval = setInterval(() => this.checkReminders(), 30000);
  }

  stopReminderCheck() {
    if (this.checkInterval) clearInterval(this.checkInterval);
    this.checkInterval = null;
    this.isRunning = false;
  }

  checkReminders(now = new Date()) {
    const today = dayKey(now);
    this.reminders.forEach((reminder) => {
      if (!isDue(reminder, now)) return;
      const key = `${reminder.id}@${today}`;
      if (this.fired.has(key)) return;
      this.fired.add(key);
      this.saveFired();
      this.onFire?.(reminder);
    });
  }

  // used by <ReminderRunner /> after it loads the full list from the server
  setReminders(reminders) {
    this.reminders = reminders || [];
  }

  // kept for older code (HabitReminder calls this after saving): ask the runner to reload everything
  updateReminders() {
    window.dispatchEvent(new Event("notifications:changed"));
  }
}

export default ReminderNotificationService;