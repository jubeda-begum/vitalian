import { supabase } from "../config/supabaseClient.js";

export const logHabit = async (logData) => {
  return await supabase.from("habit_logs").insert([logData]).select();
};

export const getHabitLogs = async (habitId) => {
  return await supabase.from("habit_logs").select("*").eq("habit_id", habitId);
};

export const getHabitLogsByDate = async (habitId, dateString) => {
  return await supabase
    .from("habit_logs")
    .select("*")
    .eq("habit_id", habitId)
    .eq("date", dateString);
};