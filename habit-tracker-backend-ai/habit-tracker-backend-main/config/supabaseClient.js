import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

// Prefer the secret service key (server only). With it you can turn Row Level Security ON,
// so nobody can read your tables directly with the public anon key.
// Falls back to the anon key so existing setups keep working.
const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

export const supabase = createClient(process.env.SUPABASE_URL, key);
