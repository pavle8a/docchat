"use server";

import { after } from "next/server";
import { refresh } from "next/cache";
import { DEMO_READ_ONLY, getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/billing";
import { BUCKET, processDocument } from "@/lib/documents/process";
import { MAX_FILE_MB } from "@/lib/documents/limits";

export type UploadState = { error?: string };

/**
 * Upload a PDF: save the file in Storage, add a "processing" row to the
 * documents table, then read, chunk and embed it in the background (after()).
 * The page shows "Processing" and refreshes itself until it is ready.
 */
export async function uploadDocument(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const user = await getCurrentUser();
  if (user.isDemo) return { error: DEMO_READ_ONLY };
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PDF file to upload." };
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return { error: `"${file.name}" is not a PDF. Upload a .pdf file.` };
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return { error: `"${file.name}" is larger than ${MAX_FILE_MB} MB. Upload a smaller PDF.` };
  }

  const supabase = await createClient();

  // Each plan holds a number of documents (src/lib/plans.ts).
  const { plan } = await getUserPlan(supabase);
  const { count } = await supabase.from("documents").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= plan.documentLimit) {
    return {
      error:
        plan.id === "free"
          ? `The Free plan holds up to ${plan.documentLimit} documents. Delete one, or upgrade to Pro on the Plan page.`
          : `The ${plan.name} plan holds up to ${plan.documentLimit} documents. Delete one to upload another.`,
    };
  }

  const id = crypto.randomUUID();
  const storagePath = `${user.id}/${id}.pdf`; // the user's own folder (see the Storage policies)
  const bytes = new Uint8Array(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, bytes, { contentType: "application/pdf" });
  if (uploadError) {
    console.error("Storage upload failed:", uploadError.message);
    return { error: "The file could not be uploaded. Check your connection and try again." };
  }

  const doc = { id, file_name: file.name, storage_path: storagePath };
  const { error: insertError } = await supabase
    .from("documents")
    .insert({ ...doc, size_bytes: file.size });
  if (insertError) {
    console.error("Saving document failed:", insertError.message);
    await supabase.storage.from(BUCKET).remove([storagePath]);
    return { error: "The document could not be saved. Try again in a minute." };
  }

  // Runs after the response is sent, so the user sees "Processing" right away.
  after(() => processDocument(supabase, doc, bytes));
  refresh();
  return {};
}

/** Process a failed (or stuck) document again, using the file already in Storage. */
export async function retryDocument(id: string) {
  if ((await getCurrentUser()).isDemo) return; // read-only (the buttons are hidden too)
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("documents")
    .update({ status: "processing", error: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id, file_name, storage_path")
    .single();

  if (doc) after(() => processDocument(supabase, doc));
  refresh();
}

/** Delete a document: its file in Storage, its row, and (automatically) its chunks. */
export async function deleteDocument(id: string) {
  if ((await getCurrentUser()).isDemo) return; // read-only (the buttons are hidden too)
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("documents")
    .delete()
    .eq("id", id)
    .select("storage_path")
    .single();

  if (doc) await supabase.storage.from(BUCKET).remove([doc.storage_path]);
  refresh();
}
