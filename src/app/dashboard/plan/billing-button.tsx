"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { openBillingPortal, startCheckout, type BillingState } from "./actions";

/** "Upgrade to Pro" or "Manage billing". Both open a Stripe page. */
export function BillingButton({ kind }: { kind: "upgrade" | "manage" }) {
  const action = kind === "upgrade" ? startCheckout : openBillingPortal;
  const [state, formAction, pending] = useActionState<BillingState>(action, {});

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={pending}
        className={`${buttonClass(kind === "upgrade" ? "primary" : "secondary")} max-sm:h-10`}
      >
        {pending ? (
          <>
            <Spinner />
            Opening Stripe…
          </>
        ) : kind === "upgrade" ? (
          "Upgrade to Pro"
        ) : (
          "Manage billing"
        )}
      </button>
      {state.error && (
        <p role="alert" className="mt-2 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
