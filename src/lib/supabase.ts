import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Public (anon / publishable) credentials only — never put the service role key here.
const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const key = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
  import.meta.env["VITE_SUPABASE_ANON_KEY"]) as string | undefined;

/** Null until the env vars are set; the site then falls back to the static content in data.ts. */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: typeof window !== "undefined", autoRefreshToken: true },
      })
    : null;

export const backendEnabled = supabase !== null;
