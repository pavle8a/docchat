"use client";

import { useActionState } from "react";
import { tryDemo, type AuthFormState } from "@/app/(auth)/actions";
import { buttonClass } from "./ui/button";
import { Spinner } from "./ui/spinner";

/**
 * "Try the demo": logs into the shared demo account with Harbor Lane's
 * documents and opens the chat. Errors show inline under the button.
 */
export function DemoButton({ variant = "secondary" }: { variant?: "primary" | "secondary" }) {
  const [state, formAction, pending] = useActionState<AuthFormState>(tryDemo, {});

  return (
    <form action={formAction}>
      <button type="submit" disabled={pending} className={`${buttonClass(variant)} max-sm:h-10`}>
        {pending && <Spinner />}
        {pending ? "Opening demo…" : "Try the demo"}
      </button>
      {state.error && (
        <p role="alert" className="mt-2 max-w-xs rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
