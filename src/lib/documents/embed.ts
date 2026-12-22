import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// The "embed" Edge Function accepts up to 10 texts per call, but 10 long
// sections can use up its 2 seconds of CPU (error 546). 5 stays well inside.
const BATCH_SIZE = 5;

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
    const batch = texts.slice(i, i + BATCH_SIZE);
    // A function that was asleep sometimes fails its first call: try twice.
    const result = (await embedBatch(supabase, batch)) ?? (await embedBatch(supabase, batch));
    if (!result) throw new Error("embed-failed");
    embeddings.push(...result);
  }
  return embeddings;
}

/** One call to the "embed" function. Returns null if it failed. */
async function embedBatch(supabase: SupabaseClient, texts: string[]) {
  const { data, error } = await supabase.functions.invoke<{ embeddings: number[][] }>("embed", {
    body: { texts },
  });
  if (data?.embeddings) return data.embeddings;
  console.error("Embed function failed:", error?.message ?? error);
  return null;
}
