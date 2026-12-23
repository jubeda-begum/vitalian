import { supabase } from "../config/supabaseClient.js";

export const createNotification = async (notification) => {
  return await supabase.from("notifications").insert([notification]).select();
};

export const getNotificationsByUser = async (userId) => {
  return await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
};

export const getNotificationsByHabit = async (habitId, userId) => {
  return await supabase
    .from("notifications")
    .select("*")
    .eq("habit_id", habitId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
};

export const updateNotification = async (id, data) => {
  return await supabase.from("notifications").update(data).eq("id", id).select();
};

export const deleteNotification = async (id, userId) => {
  return await supabase.from("notifications").delete().eq("id", id).eq("user_id", userId);
};

export const markNotificationAsRead = async (id, userId) => {
  return await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("user_id", userId)
    .select();
};
