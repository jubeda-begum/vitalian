import { supabase } from "../config/supabaseClient.js";

// simple in-memory store used when USE_FAKE_DB=true in .env
let fakeUsers = [];
let nextFakeId = 1;

const useFake = () => process.env.USE_FAKE_DB === "true";

export const createUser = async (userData) => {
  if (useFake()) {
    const user = { id: nextFakeId++, ...userData };
    fakeUsers.push(user);
    return { data: [user], error: null };
  }

  return await supabase.from("users").insert([userData]).select();
};

export const findUserByEmail = async (email) => {
  if (useFake()) {
    const user = fakeUsers.find((u) => u.email === email);
    return { data: user || null, error: null };
  }

  return await supabase.from("users").select("*").eq("email", email).single();
};

export const getUserById = async (userId) => {
  if (useFake()) {
    const user = fakeUsers.find((u) => u.id == userId);
    return { data: user || null, error: null };
  }

  return await supabase.from("users").select("*").eq("id", userId).single();
};

export const updateUser = async (userId, userData) => {
  if (useFake()) {
    const idx = fakeUsers.findIndex((u) => u.id == userId);
    if (idx === -1) return { data: null, error: null };
    fakeUsers[idx] = { ...fakeUsers[idx], ...userData };
    return { data: [fakeUsers[idx]], error: null };
  }

  return await supabase.from("users").update(userData).eq("id", userId).select();
};