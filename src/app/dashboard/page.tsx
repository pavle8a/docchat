import type { Metadata } from "next";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Documents | DocChat" };

/**
 * The documents page. In Phase 3 this lists uploaded PDFs with their status;
 * for now every account starts with the empty state.
 */
export default function DashboardPage() {
  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="mt-1 text-sm text-ink-2">The PDFs DocChat answers from.</p>
        </div>
        <UploadButton />
      </div>

      {/* Empty state (see CLAUDE.md "Empty states") */}
      <div className="mt-8 rounded-lg border border-line p-6">
        <p className="text-sm font-medium">No documents yet</p>
        <p className="mt-1 text-sm text-ink-2">
          Upload a PDF, such as a tenant handbook or fee schedule, to start asking questions.
        </p>
        <div className="mt-4">
          <UploadButton variant="secondary" />
        </div>
      </div>
    </div>
  );
}

/** Uploading arrives in Phase 3; until then the button is shown but disabled. */
function UploadButton({ variant = "primary" }: { variant?: "primary" | "secondary" }) {
  return (
    <button type="button" disabled title="Uploading is coming soon" className={buttonClass(variant)}>
      Upload PDF
    </button>
  );
}
