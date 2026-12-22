import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The shared "Try the demo" account is one user for every visitor, so it gets
 * a bigger daily limit than one Free user (20). Each question costs a fraction
 * of a cent with Haiku, so 100 a day stays under about $1.
 */
export const DEMO_DAILY_QUESTION_LIMIT = 100;

/**
 * How many questions the user can still ask today. The limit comes from their
 * plan (Free: 20, Pro: 500, see src/lib/plans.ts). Every question adds a row
 * to the questions table; the count resets at midnight UTC.
 */
export async function questionsLeftToday(supabase: SupabaseClient, dailyLimit: number) {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const { count, error } = await supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .gte("created_at", startOfDay.toISOString());
  if (error) {
    console.error("Counting questions failed:", error.code, error.message);
    throw new Error("count-failed");
  }
  return Math.max(0, dailyLimit - (count ?? 0));
}

/** Counts one question against today's limit. */
export async function recordQuestion(supabase: SupabaseClient) {
  const { error } = await supabase.from("questions").insert({});
  if (error) console.error("Recording a question failed:", error.code, error.message);
}
