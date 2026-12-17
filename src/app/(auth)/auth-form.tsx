"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { buttonClass } from "@/components/ui/button";
import { logIn, signUp, type AuthFormState } from "./actions";

/**
 * The form used by both /login and /signup.
 * useActionState gives us the server's reply (errors) and a "pending" flag (loading state).
 */
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    isSignup ? signUp : logIn,
    {},
  );

  // Sign-up worked, but Supabase wants the email confirmed first.
  if (state.checkEmail) {
    return (
      <div className="rounded-lg border border-line p-6">
        <h2 className="text-xl font-semibold">Check your email</h2>
        <p className="mt-2 text-sm text-ink-2">
          We sent a confirmation link to <span className="font-medium text-ink">{state.email}</span>.
          Open it to finish creating your account.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.error && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}

      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        defaultValue={state.email}
        required
        invalid={Boolean(state.error)}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={isSignup ? "new-password" : "current-password"}
        hint={isSignup ? "At least 8 characters." : undefined}
        required
        invalid={Boolean(state.error)}
      />

      <button type="submit" disabled={pending} className={`${buttonClass("primary")} w-full`}>
        {pending && <Spinner />}
        {isSignup
          ? pending
            ? "Creating account…"
            : "Create account"
          : pending
            ? "Logging in…"
            : "Log in"}
      </button>

      <p className="text-sm text-ink-2">
        {isSignup ? "Already have an account? " : "New to DocChat? "}
        <Link
          href={isSignup ? "/login" : "/signup"}
          className="rounded-sm font-medium text-accent hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
