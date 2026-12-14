import "server-only";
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
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims) {
    redirect("/login");
  }

  return { id: claims.sub, email: String(claims.email ?? "") };
}
