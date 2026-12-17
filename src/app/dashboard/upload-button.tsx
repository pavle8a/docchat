"use client";

import { useActionState, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { MAX_FILE_MB } from "@/lib/documents/limits";
import { uploadDocument, type UploadState } from "./actions";

/**
 * "Upload PDF" button. Clicking it opens the file picker; choosing a file
 * uploads it right away. Errors show inline under the button.
 */
export function UploadButton({ variant = "primary" }: { variant?: "primary" | "secondary" }) {
  const [state, formAction, pending] = useActionState<UploadState, FormData>(uploadDocument, {});
  const [tooLarge, setTooLarge] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function onFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Checked here too, so a huge file is never sent to the server.
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setTooLarge(`"${file.name}" is larger than ${MAX_FILE_MB} MB. Upload a smaller PDF.`);
      e.target.value = "";
      return;
    }
    setTooLarge(null);
    formRef.current?.requestSubmit();
  }

  const error = tooLarge ?? state.error;

  return (
    <form ref={formRef} action={formAction} className="max-w-sm">
      <input
        ref={inputRef}
        type="file"
        name="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={onFileChosen}
      />
      <button
        type="button"
        disabled={pending}
        onClick={() => inputRef.current?.click()}
        className={`${buttonClass(variant)} max-sm:h-10`}
      >
        {pending ? (
          <>
            <Spinner />
            Uploading…
          </>
        ) : (
          "Upload PDF"
        )}
      </button>
      {error && (
        <p role="alert" className="mt-2 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
