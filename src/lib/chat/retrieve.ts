import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { embedTexts } from "@/lib/documents/embed";
import type { Source } from "./types";

/** How many chunks Claude reads per question: enough for questions that span two documents. */
export const TOP_K = 8;

type MatchRow = { document_id: string; file_name: string; section: string; content: string };

/**
 * Step 1 of answering: find the chunks closest in meaning to the question.
 * The question is embedded with the same gte-small model as the chunks
 * (our "embed" Edge Function), then the database function match_chunks
 * (supabase/migrations) returns the most similar chunks of this user's documents.
 */
export async function findRelevantChunks(supabase: SupabaseClient, searchText: string): Promise<Source[]> {
  const [embedding] = await embedTexts(supabase, [searchText]);

  const { data, error } = await supabase.rpc("match_chunks", {
    query_embedding: JSON.stringify(embedding),
    match_count: TOP_K,
  });
  if (error) {
    console.error("match_chunks failed:", error.code, error.message);
    throw new Error("search-failed");
  }

  return (data as MatchRow[]).map((row) => ({
    documentId: row.document_id,
    fileName: row.file_name,
    section: row.section,
    // Every chunk starts with "<section>\n\n" (see chunk.ts). Claude gets the
    // section as the title, so the text it can quote is just the body.
    text: row.content.startsWith(row.section) ? row.content.slice(row.section.length).trim() : row.content,
  }));
}
