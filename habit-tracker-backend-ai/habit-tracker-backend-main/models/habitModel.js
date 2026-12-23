import { supabase } from "../config/supabaseClient.js";

export const createHabit = async (habit) => {
  return await supabase.from("habits").insert([habit]).select();
};

export const getHabitsByUser = async (userId) => {
  return await supabase.from("habits").select("*").eq("user_id", userId);
};

// every lookup below is limited to the owner, so one user can never touch another user's habit
export const getHabitById = async (id, userId) => {
  return await supabase.from("habits").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
};

export const updateHabit = async (id, userId, data) => {
  return await supabase.from("habits").update(data).eq("id", id).eq("user_id", userId).select();
};

export const deleteHabit = async (id, userId) => {
  return await supabase.from("habits").delete().eq("id", id).eq("user_id", userId).select();
};