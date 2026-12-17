import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
};

/**
 * Returns the logged-in user, or sends the visitor to /login.
 * Use this in every server-side place that needs the user: it verifies the
 * session token instead of trusting the browser.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  // The session check compares the token's expiry with the current time.
  // io() tells Next.js to do this on every request, never once at build time.
  await io();

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims) {
    redirect("/login");
  }

  return { id: claims.sub, email: String(claims.email ?? "") };
}
