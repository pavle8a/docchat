import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

const BATCH_SIZE = 10; // the "embed" Edge Function accepts at most 10 texts per call

/**
 * Step 3 of processing a PDF: turn each chunk into an embedding, a list of 384
 * numbers that captures its meaning. Similar meaning = similar numbers, which
 * is how the chat finds the right chunks for a question (Phase 4).
 *
 * The work happens in our Supabase Edge Function "embed"
 * (supabase/functions/embed/index.ts), which runs the free gte-small model.
 * `supabase` must be a logged-in client: the function only accepts logged-in users.
 */
export async function embedTexts(supabase: SupabaseClient, texts: string[]) {
  const embeddings: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const { data, error } = await supabase.functions.invoke<{ embeddings: number[][] }>("embed", {
      body: { texts: texts.slice(i, i + BATCH_SIZE) },
    });
    if (error || !data?.embeddings) {
      console.error("Embed function failed:", error);
      throw new Error("embed-failed");
    }
    embeddings.push(...data.embeddings);
  }
  return embeddings;
}
