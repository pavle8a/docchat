import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/**
 * A Supabase client with the SECRET key. It skips Row Level Security, so it
 * can change any user's data. Use it only where there is no logged-in user
 * and the request is verified another way: the Stripe webhook, and the
 * weekly keep-alive ping (src/app/api/keep-alive/route.ts).
 * Never import this into a Client Component.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY is not set. Add it to .env.local (and to Vercel as a Secret).");
  }
  return createClient(supabaseUrl(), secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
