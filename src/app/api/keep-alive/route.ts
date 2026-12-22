import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/keep-alive
 * Free Supabase projects pause after a week without activity. Vercel calls
 * this once a week (see "crons" in vercel.json), and the one small database
 * query below counts as activity, so the project never pauses.
 *
 * If CRON_SECRET is set on Vercel, Vercel sends it with the request and only
 * those calls are accepted.
 */
export async function GET(request: Request) {
  await connection(); // run on every call, never once at build time

  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // subscriptions is the table the secret key may read (see its migration).
  const { error } = await createAdminClient().from("subscriptions").select("user_id").limit(1);
  if (error) {
    console.error("Keep-alive query failed:", error.message);
    return Response.json({ ok: false }, { status: 500 });
  }
  return Response.json({ ok: true });
}
