import { supabase } from "../config/supabaseClient.js";

export const addMood = async (moodData) => {
  return await supabase.from("moods").insert([moodData]).select();
};

export const getMoodsByUser = async (userId) => {
  return await supabase.from("moods").select("*").eq("user_id", userId);
};