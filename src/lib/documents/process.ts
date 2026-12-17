import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { extractPdf } from "./extract";
import { chunkDocument } from "./chunk";
import { embedTexts } from "./embed";

export const BUCKET = "documents";

type DocumentToProcess = { id: string; file_name: string; storage_path: string };

/**
 * Turns an uploaded PDF into searchable chunks:
 * read the text (extract.ts) > split by section (chunk.ts) > embed (embed.ts) > save.
 * Ends with the document's status set to "ready", or "failed" with a reason
 * the user can act on. Never throws.
 *
 * Pass `file` when the PDF is already in memory (right after upload);
 * otherwise it is downloaded from Storage (when retrying).
 */
export async function processDocument(
  supabase: SupabaseClient,
  doc: DocumentToProcess,
  file?: Uint8Array,
) {
  try {
    if (!file) {
      const { data, error } = await supabase.storage.from(BUCKET).download(doc.storage_path);
      if (error) throw new ProcessingError("The stored file is missing. Delete this document and upload it again.");
      file = new Uint8Array(await data.arrayBuffer());
    }

    let pdf;
    try {
      pdf = await extractPdf(file);
    } catch (e) {
      console.error("PDF could not be read:", e);
      throw new ProcessingError(
        "This file could not be read as a PDF. Check that it opens on your computer and is not password-protected.",
      );
    }

    const title = pdf.title ?? doc.file_name.replace(/\.pdf$/i, "");
    const chunks = chunkDocument(title, pdf.blocks);
    if (chunks.length === 0) {
      throw new ProcessingError(
        "No text found in this PDF. It may be a scanned image; upload a PDF with selectable text.",
      );
    }

    let embeddings;
    try {
      embeddings = await embedTexts(supabase, chunks.map((c) => c.content));
    } catch {
      throw new ProcessingError("The search index could not be built. Try again in a minute.");
    }

    // Replace any chunks from an earlier attempt.
    await supabase.from("chunks").delete().eq("document_id", doc.id);
    const { error: insertError } = await supabase.from("chunks").insert(
      chunks.map((chunk, i) => ({
        document_id: doc.id,
        position: i,
        section: chunk.section,
        content: chunk.content,
        embedding: JSON.stringify(embeddings[i]), // pgvector reads "[0.1,0.2,...]"
      })),
    );
    if (insertError) {
      console.error("Saving chunks failed:", insertError.message);
      throw new ProcessingError("The document could not be saved. Try again in a minute.");
    }

    await supabase
      .from("documents")
      .update({
        status: "ready",
        error: null,
        title,
        page_count: pdf.pageCount,
        chunk_count: chunks.length,
      })
      .eq("id", doc.id);
  } catch (e) {
    const message =
      e instanceof ProcessingError ? e.message : "Something went wrong while processing. Try again.";
    if (!(e instanceof ProcessingError)) console.error("Processing failed:", e);
    await supabase.from("documents").update({ status: "failed", error: message }).eq("id", doc.id);
  }
}

/** An error whose message is written for the user. */
class ProcessingError extends Error {}
