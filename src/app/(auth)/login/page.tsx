import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoButton } from "@/components/demo-button";
import { AuthForm } from "../auth-form";
import { LinkNotice } from "./link-notice";

export const metadata: Metadata = { title: "Log in | DocChat" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Log in to DocChat</h1>
      <p className="mt-2 text-sm text-ink-2">Ask questions about your documents.</p>
      <div className="mt-8">
        {/* Reads the URL, so it sits in Suspense; the rest of the page stays static. */}
        <Suspense fallback={null}>
          <LinkNotice />
        </Suspense>
        <AuthForm mode="login" />
      </div>
      <div className="mt-8 border-t border-line pt-6">
        <p className="text-sm font-medium">Just looking around?</p>
        <p className="mt-1 text-sm text-ink-2">
          Open the demo account with a property manager&apos;s documents. No sign-up needed.
        </p>
        <div className="mt-3">
          <DemoButton />
        </div>
      </div>
    </>
  );
}
