import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { buttonClass } from "@/components/ui/button";
import { ReloadButton } from "../refresh";
import { Chat, type ChatDocument } from "./chat";

export const metadata: Metadata = { title: "Chat | DocChat" };

/**
 * The chat page: ask questions, get answers from your documents with sources.
 * The chat needs the list of ready documents, which loads inside <Suspense>.
 */
export default function ChatPage() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatWithDocuments />
    </Suspense>
  );
}

async function ChatWithDocuments() {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("id, file_name")
    .eq("status", "ready")
    .order("created_at", { ascending: true })
    .returns<{ id: string; file_name: string }[]>();

  if (error) {
    console.error("Loading documents failed:", error.code, error.message);
    return (
      <div className="max-w-xl rounded-md bg-danger-soft p-4 text-sm text-danger">
        <p>Your documents could not be loaded. Check your connection and try again.</p>
        <div className="mt-3">
          <ReloadButton />
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="max-w-xl rounded-lg border border-line p-6">
        <p className="text-sm font-medium">No documents to search yet</p>
        <p className="mt-1 text-sm text-ink-2">
          Upload a PDF on the Documents page. Once it shows Ready, you can ask about it here.
        </p>
        <div className="mt-4">
          <Link href="/dashboard" className={buttonClass("secondary")}>
            Go to Documents
          </Link>
        </div>
      </div>
    );
  }

  const documents: ChatDocument[] = data.map((d) => ({ id: d.id, name: d.file_name }));
  return <Chat documents={documents} />;
}

function ChatSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-label="Loading chat">
      <div className="h-8 w-40 animate-pulse rounded-sm bg-surface motion-reduce:animate-none" />
      <div className="mt-auto h-10 w-full animate-pulse rounded-md bg-surface motion-reduce:animate-none" />
    </div>
  );
}
