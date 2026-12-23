// Run from the backend folder:  node check-notifications.mjs
// Tries to save a test reminder straight to your database and tells you exactly what fails.
import "dotenv/config";
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(process.env.SUPABASE_URL, key);
const show = (label, err) =>
  console.log(label, err ? `FAILED -> ${err.message}${err.details ? " | " + err.details : ""}${err.hint ? " | hint: " + err.hint : ""}` : "OK");

const habitModel = fs.existsSync("models/habitModel.js") ? fs.readFileSync("models/habitModel.js", "utf8") : "";
console.log("1) models/habitModel.js has getHabitById:", habitModel.includes("getHabitById"));
const controller = fs.existsSync("controllers/notificationController.js") ? fs.readFileSync("controllers/notificationController.js", "utf8") : "";
console.log("2) notificationController shows the real error:", controller.includes("Could not save the reminder: ${error.message}"));

const { data: habits, error: habitsError } = await supabase.from("habits").select("id,user_id,title").limit(1);
show("3) can read habits:", habitsError);
if (!habits?.length) {
  console.log("   No habit found. Create a habit in the app first, then run this again.");
  process.exit(0);
}
const habit = habits[0];

const columns = ["id", "user_id", "habit_id", "title", "message", "notification_time", "notification_day", "is_recurring", "is_read", "created_at"];
const check = await supabase.from("notifications").select(columns.join(",")).limit(1);
show("4) notifications table has every column the app uses:", check.error);

const row = {
  user_id: habit.user_id,
  habit_id: habit.id,
  title: "Reminder: test",
  message: "test",
  notification_time: "08:30",
  notification_day: "MON",
  is_recurring: true,
  is_read: false,
  created_at: new Date().toISOString(),
};
const insert = await supabase.from("notifications").insert([row]).select();
show("5) saving a test reminder:", insert.error);
if (insert.data?.[0]) {
  await supabase.from("notifications").delete().eq("id", insert.data[0].id);
  console.log("   (the test row was removed again)");
}

if (!insert.error) {
  console.log("\nThe database side is fine. Restart the backend (Ctrl+C, npm run dev) and try the reminder again.");
  console.log("If it still fails, copy the text after 'Set reminder error:' from the backend terminal.");
} else {
  console.log("\nSend me the FAILED line above. It names the exact problem.");
}