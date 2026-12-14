import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * The link in Supabase's confirmation email lands here (only used when
 * "Confirm email" is on). It turns the link into a login session.
 *
 * Supabase can send two kinds of links:
 * - `?code=...`: only works in the same browser the user signed up in.
 * - `?token_hash=...&type=...`: works in any browser (used if the email
 *   template is customized to send it).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let errorMessage = params.get("error_description"); // Supabase reports some errors in the URL

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/dashboard", request.url));
    errorMessage = error.message;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL("/dashboard", request.url));
    errorMessage = error.message;
  }

  // Shows up in the terminal / Vercel logs, to help with debugging.
  console.error("Email link login failed:", errorMessage ?? "no code in the link");

  // The email is usually confirmed already; the user just needs to log in.
  return NextResponse.redirect(new URL("/login?notice=link", request.url));
}
