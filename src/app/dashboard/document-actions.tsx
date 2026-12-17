"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { deleteDocument, retryDocument } from "./actions";

// Small buttons, but 40px tall on phones so they are easy to tap.
const small = (variant: "ghost" | "danger") => `${buttonClass(variant, "sm")} max-sm:h-10`;

/** The buttons at the end of a document row: Retry (when it failed) and Delete. */
export function DocumentActions({ id, name, canRetry }: { id: string; name: string; canRetry: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"retry" | "delete" | null>(null);

  const run = (action: "retry" | "delete") => {
    setBusy(action);
    startTransition(async () => {
      if (action === "retry") await retryDocument(id);
      else await deleteDocument(id);
      setConfirming(false);
    });
  };

  if (confirming) {
    return (
      <div className="flex items-center justify-end gap-2">
        <button type="button" className={small("ghost")} onClick={() => setConfirming(false)} disabled={pending}>
          Cancel
        </button>
        <button
          type="button"
          className={small("danger")}
          onClick={() => run("delete")}
          disabled={pending}
          aria-label={`Delete ${name}`}
        >
          {pending && busy === "delete" ? (
            <>
              <Spinner />
              Deleting…
            </>
          ) : (
            "Delete"
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {canRetry && (
        <button
          type="button"
          className={small("ghost")}
          onClick={() => run("retry")}
          disabled={pending}
          aria-label={`Retry ${name}`}
        >
          {pending && busy === "retry" ? (
            <>
              <Spinner />
              Retrying…
            </>
          ) : (
            "Retry"
          )}
        </button>
      )}
      <button
        type="button"
        className={small("ghost")}
        onClick={() => setConfirming(true)}
        disabled={pending}
        aria-label={`Delete ${name}`}
      >
        Delete
      </button>
    </div>
  );
}
