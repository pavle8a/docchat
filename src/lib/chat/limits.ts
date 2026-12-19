import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Plan } from "@/lib/plans";

/**
 * The daily question limit (Free: 20, Pro: 500, see src/lib/plans.ts).
 * Every question adds a row to the questions table; the count resets at
 * midnight UTC.
 */
export async function questionsLeftToday(supabase: SupabaseClient, plan: Plan) {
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
  return Math.max(0, plan.dailyQuestionLimit - (count ?? 0));
}

/** Counts one question against today's limit. */
export async function recordQuestion(supabase: SupabaseClient) {
  const { error } = await supabase.from("questions").insert({});
  if (error) console.error("Recording a question failed:", error.code, error.message);
}
