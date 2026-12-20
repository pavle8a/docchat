import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  /** The shared "Try the demo" account, which is read-only (see isDemoClaims). */
  isDemo: boolean;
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

  return { id: claims.sub, email: String(claims.email ?? ""), isDemo: isDemoClaims(claims) };
}

/**
 * The demo account is marked with app_metadata.demo = true by
 * `npm run setup-demo`. Users can't change their own app_metadata, and the
 * database checks the same flag (supabase/migrations/20261220000000_demo_account.sql).
 */
export function isDemoClaims(claims: { app_metadata?: unknown }) {
  const appMetadata = (claims.app_metadata ?? {}) as { demo?: unknown };
  return appMetadata.demo === true;
}

/** Shown when the demo account tries to change something. */
export const DEMO_READ_ONLY =
  "The demo account is read-only. Create a free account to upload your own documents.";
