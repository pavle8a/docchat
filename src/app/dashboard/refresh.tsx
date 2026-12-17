"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/ui/button";

/**
 * Rendered only while a document is processing: reloads the list every
 * 3 seconds so its status changes to "Ready" (or "Failed") by itself.
 */
export function RefreshWhileProcessing() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}

/** "Try again" button for when the document list could not load. */
export function ReloadButton() {
  const router = useRouter();
  return (
    <button type="button" className={buttonClass("secondary")} onClick={() => router.refresh()}>
      Try again
    </button>
  );
}
