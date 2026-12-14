"use client";

import { useSearchParams } from "next/navigation";

/**
 * Shown on /login when an email link couldn't log the user in automatically
 * (e.g. it was opened in a different browser, or it expired).
 */
export function LinkNotice() {
  const notice = useSearchParams().get("notice");
  if (notice !== "link") return null;

  return (
    <p role="status" className="mb-6 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-2">
      That email link couldn&apos;t log you in automatically. If you just confirmed your email, log
      in with your password below.
    </p>
  );
}
