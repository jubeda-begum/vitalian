import { useEffect, useState } from "react";
import API from "../services/api";
import ReminderNotificationService from "../services/reminderNotificationService";

function HabitReminder({ habitId, habitTitle, enabled }) {
  const [reminder, setReminder] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [reminderTime, setReminderTime] = useState("09:00");
  const [reminderDays, setReminderDays] = useState(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]);
  const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const dayShorts = ["M", "T", "W", "T", "F", "S", "S"];

  useEffect(() => {
    if (enabled) {
      fetchReminder();
    }
  }, [habitId, enabled]);

  const fetchReminder = async () => {
    try {
      const res = await API.get(`/api/notifications?habit_id=${habitId}`);
      const data = res?.data || [];

      if (data.length > 0) {
        setReminder(data[0]);
        setReminderTime(data[0]?.notification_time || "09:00");
        const days = [...new Set(data.map((n) => n.notification_day).filter(Boolean))];
        if (days.length > 0) setReminderDays(days);
      }
    } catch (error) {
      console.error("Reminder error:", error);
    }
  };

  const toggleDay = (day) => {
    setReminderDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const saveReminder = async () => {
    try {
      if (reminderDays.length === 0) {
        alert("Please select at least one day");
        return;
      }

      const response = await API.post("/api/notifications/set-reminder", {
        habit_id: habitId,
        time: reminderTime,
        days_of_week: reminderDays
      });

      if (response.data) {
        // Initialize reminder service with new reminders
        if (!window.reminderService) {
          window.reminderService = new ReminderNotificationService();
        }
        window.reminderService.updateReminders(response.data.data || []);
        if (!window.reminderService.isRunning) {
          window.reminderService.startReminderCheck(response.data.data || []);
        }

        setIsEditing(false);
        alert(`Reminder saved successfully! You'll receive notifications at ${reminderTime} on ${reminderDays.join(", ")}`);
      }
    } catch (error) {
      console.error("Error saving reminder:", error);
      alert(`Failed to save reminder: ${error.response?.data?.message || error.message}`);
    }
  };

  if (!enabled) return null;

  return (
    <div className="bg-slate-100 dark:bg-slate-700/50 rounded-lg p-3 border border-slate-200 dark:border-slate-600">
      {!isEditing ? (
        <div className="flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">🔔 Reminders</p>
            {reminder && (
              <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">
                {reminder.notification_time}
              </p>
            )}
          </div>
          <button
            onClick={() => setIsEditing(true)}
            className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 text-xs font-semibold"
          >
            Edit
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <label className="block text-xs text-slate-700 dark:text-slate-300 font-semibold">
            Reminder Time
          </label>
          <input
            type="time"
            value={reminderTime}
            onChange={(e) => setReminderTime(e.target.value)}
            className="w-full bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-slate-900 dark:text-white px-2 py-1 rounded text-xs"
          />
          <label className="block text-xs text-slate-700 dark:text-slate-300 font-semibold mt-2">
            Repeat On
          </label>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, idx) => (
              <button
                key={day}
                onClick={() => toggleDay(day)}
                className={`py-1 rounded text-xs font-bold transition-colors ${
                  reminderDays.includes(day)
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-400"
                }`}
              >
                {dayShorts[idx]}
              </button>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <button
              onClick={saveReminder}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-1 rounded text-xs font-bold"
            >
              Save
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="flex-1 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 text-slate-800 dark:text-slate-200 py-1 rounded text-xs font-bold"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default HabitReminder;
