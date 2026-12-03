import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Public (anon / publishable) credentials only — never put the service role key here.
const directUrl = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)
  ?.trim()
  .replace(/\/+$/, "");
const key = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
  import.meta.env["VITE_SUPABASE_ANON_KEY"]) as string | undefined;

const inBrowser = typeof window !== "undefined";

// In the browser, data and sign-in go through our own domain (/sb → src/routes/sb/$.tsx)
// so fans whose ISP blocks *.supabase.co can still use the site. The server talks to
// Supabase directly.
const apiUrl = inBrowser ? `${window.location.origin}/sb` : directUrl;

/** Null until the env vars are set; the site then falls back to the static content in data.ts. */
export const supabase: SupabaseClient | null =
  apiUrl && directUrl && key
    ? createClient(apiUrl, key, {
        auth: { persistSession: inBrowser, autoRefreshToken: true, storageKey: "gravity-auth" },
      })
    : null;

/**
 * Realtime uses a websocket, which the /sb proxy can't carry, so it connects to Supabase
 * directly. Where that's blocked, it fails quietly and the pages fall back to polling.
 */
export const realtime: SupabaseClient | null =
  inBrowser && directUrl && key
    ? createClient(directUrl, key, {
        auth: { persistSession: false, autoRefreshToken: false, storageKey: "gravity-realtime" },
      })
    : null;

export const backendEnabled = supabase !== null;
