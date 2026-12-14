import type { Metadata } from "next";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in | DocChat" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Log in to DocChat</h1>
      <p className="mt-2 text-sm text-ink-2">Ask questions about your documents.</p>
      <div className="mt-8">
        <AuthForm mode="login" />
      </div>
    </>
  );
}
