"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** What the sign-up and log-in forms show after submitting. */
export type AuthFormState = {
  error?: string;
  checkEmail?: boolean; // sign-up done, but Supabase wants the email confirmed first
  email?: string; // keeps the email in the field after an error
};

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const invalid = validate(email, password);
  if (invalid) return { error: invalid, email };

  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "";
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // Only used if "Confirm email" is turned on in Supabase.
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) return { error: friendlyError(error.message, error.code), email };

  // No session means Supabase sent a confirmation email first.
  if (!data.session) return { checkEmail: true, email };

  redirect("/dashboard");
}

export async function logIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Enter your email and password.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { error: friendlyError(error.message, error.code), email };

  redirect("/dashboard");
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/* ---------- helpers ---------- */

function validate(email: string, password: string) {
  if (!email.includes("@")) return "Enter a valid email address.";
  if (password.length < 8) return "Use a password with at least 8 characters.";
  return null;
}

/** Turns Supabase error messages into plain sentences that say what to do. */
function friendlyError(message: string, code?: string) {
  switch (code) {
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Log in instead.";
    case "email_not_confirmed":
      return "Confirm your email first. Check your inbox for the link.";
    case "weak_password":
      return "Choose a stronger password: at least 8 characters, mixing letters and numbers.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a minute and try again.";
  }
  console.error("Supabase auth error:", code, message);
  return "Something went wrong on our side. Try again in a moment.";
}
