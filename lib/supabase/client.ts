import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fails fast in dev instead of a confusing runtime error deep in the realtime hook.
  console.warn(
    "Supabase env vars are missing. Copy .env.example to .env.local and fill them in.",
  );
}

/**
 * Single browser-side Supabase client. This app uses Supabase purely for
 * Realtime (Presence + Broadcast) as an ephemeral multiplayer transport —
 * there's no Postgres schema to manage, so this client needs no auth setup.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
