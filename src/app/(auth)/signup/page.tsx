import type { Metadata } from "next";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Create an account | DocChat" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Create your account</h1>
      <p className="mt-2 text-sm text-ink-2">Free plan: 3 documents and 20 questions a day.</p>
      <div className="mt-8">
        <AuthForm mode="signup" />
      </div>
    </>
  );
}
