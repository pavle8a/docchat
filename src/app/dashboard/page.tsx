import { Suspense } from "react";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { STUCK_AFTER_MINUTES } from "@/lib/documents/limits";
import { UploadButton } from "./upload-button";
import { DocumentActions } from "./document-actions";
import { RefreshWhileProcessing, ReloadButton } from "./refresh";

export const metadata: Metadata = { title: "Documents | DocChat" };

/**
 * The documents page: upload PDFs and see each one's status.
 * The heading shows instantly; the list loads inside <Suspense>.
 */
export default function DashboardPage() {
  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="mt-1 text-sm text-ink-2">The PDFs DocChat answers from.</p>
        </div>
        <Suspense fallback={<div className="h-9 w-32" />}>
          <UploadControl />
        </Suspense>
      </div>

      <div className="mt-8">
        <Suspense fallback={<ListSkeleton />}>
          <DocumentList />
        </Suspense>
      </div>
    </div>
  );
}

type DocumentRow = {
  id: string;
  file_name: string;
  title: string | null;
  size_bytes: number;
  page_count: number | null;
  chunk_count: number | null;
  status: "processing" | "ready" | "failed";
  error: string | null;
  created_at: string;
  updated_at: string;
};

/** The upload button, hidden in the read-only demo account. */
async function UploadControl() {
  const user = await getCurrentUser();
  return user.isDemo ? null : <UploadButton />;
}

async function DocumentList() {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("id, file_name, title, size_bytes, page_count, chunk_count, status, error, created_at, updated_at")
    .order("created_at", { ascending: false })
    .returns<DocumentRow[]>();

  if (error) {
    console.error("Loading documents failed:", error.code, error.message);
    return (
      <div className="rounded-md bg-danger-soft p-4 text-sm text-danger">
        <p>Your documents could not be loaded. Check your connection and try again.</p>
        <div className="mt-3">
          <ReloadButton />
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-lg border border-line p-6">
        <p className="text-sm font-medium">No documents yet</p>
        <p className="mt-1 text-sm text-ink-2">
          Upload a PDF, such as a tenant handbook or fee schedule, to start asking questions.
        </p>
        <div className="mt-4">
          <UploadButton variant="secondary" />
        </div>
      </div>
    );
  }

  const stuck = new Set(data.filter(isStuck).map((d) => d.id));
  const anyProcessing = data.some((d) => d.status === "processing" && !stuck.has(d.id));

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      {anyProcessing && <RefreshWhileProcessing />}
      <table className="w-full table-fixed text-sm">
        <thead className="bg-surface text-left text-xs font-medium text-ink-3">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="hidden w-32 px-4 py-3 font-medium sm:table-cell">Status</th>
            <th className="hidden w-20 px-4 py-3 text-right font-medium md:table-cell">Pages</th>
            <th className="hidden w-24 px-4 py-3 text-right font-medium md:table-cell">Size</th>
            <th className="hidden w-32 px-4 py-3 font-medium lg:table-cell">Uploaded</th>
            {!user.isDemo && (
              <th className="w-36 px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((doc) => (
            <tr key={doc.id} className="border-t border-line align-top hover:bg-surface">
              <td className="px-4 py-3">
                <p className="truncate font-medium" title={doc.file_name}>
                  {doc.file_name}
                </p>
                <Details doc={doc} stuck={stuck.has(doc.id)} />
              </td>
              <td className="hidden px-4 py-3 sm:table-cell">
                <Status status={doc.status} />
              </td>
              <td className="hidden px-4 py-3 text-right tabular-nums md:table-cell">
                {doc.page_count ?? "–"}
              </td>
              <td className="hidden px-4 py-3 text-right tabular-nums md:table-cell">
                {formatSize(doc.size_bytes)}
              </td>
              <td className="hidden px-4 py-3 tabular-nums text-ink-2 lg:table-cell">
                {formatDate(doc.created_at)}
              </td>
              {!user.isDemo && (
                <td className="px-4 py-2">
                  <DocumentActions
                    id={doc.id}
                    name={doc.file_name}
                    canRetry={doc.status === "failed" || stuck.has(doc.id)}
                  />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The small line under the file name. On phones it also shows the status. */
function Details({ doc, stuck }: { doc: DocumentRow; stuck: boolean }) {
  const mobileStatus = (
    <span className="mr-2 sm:hidden">
      <Status status={doc.status} />
    </span>
  );

  if (doc.status === "failed" || stuck) {
    return (
      <p className="mt-1 text-xs text-danger">
        {stuck ? "This is taking longer than expected. Retry to process it again." : doc.error}
      </p>
    );
  }
  if (doc.status === "processing") {
    return <p className="mt-1 text-xs text-ink-3">{mobileStatus}Reading and indexing…</p>;
  }
  return (
    <p className="mt-1 truncate text-xs text-ink-3" title={doc.title ?? undefined}>
      {mobileStatus}
      {doc.title} · {doc.chunk_count} sections
    </p>
  );
}

const STATUS = {
  ready: { label: "Ready", dot: "bg-success" },
  processing: { label: "Processing", dot: "bg-warning" },
  failed: { label: "Failed", dot: "bg-danger" },
} as const;

function Status({ status }: { status: DocumentRow["status"] }) {
  const { label, dot } = STATUS[status];
  return (
    <span className="inline-flex items-center gap-2 text-ink-2">
      <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

function ListSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-line" aria-label="Loading documents">
      <div className="h-10 bg-surface" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="border-t border-line px-4 py-3">
          <div className="h-4 w-1/2 animate-pulse rounded-sm bg-surface motion-reduce:animate-none" />
          <div className="mt-2 h-3 w-1/3 animate-pulse rounded-sm bg-surface motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

/* ---------- helpers ---------- */

/** Processing should take seconds; if it runs for minutes, something stopped it. */
function isStuck(doc: DocumentRow) {
  const minutes = (Date.now() - new Date(doc.updated_at).getTime()) / 60_000;
  return doc.status === "processing" && minutes > STUCK_AFTER_MINUTES;
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(iso),
  );
}
