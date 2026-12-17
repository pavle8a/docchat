import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseUrl, supabasePublishableKey } from "@/lib/supabase/env";

/**
 * Runs before every request to the pages listed in `config.matcher` below.
 * 1. Refreshes the Supabase login session cookie if it is about to expire.
 * 2. Sends logged-out visitors from /dashboard to /login,
 *    and logged-in users from /login or /signup to /dashboard.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Stops CDNs from caching a response that carries a fresh session cookie.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Checks the session (and refreshes it when needed).
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);

  const path = request.nextUrl.pathname;
  const isAuthPage = path === "/login" || path === "/signup";

  if (!isLoggedIn && path.startsWith("/dashboard")) {
    return redirectWithCookies(request, response, "/login");
  }
  if (isLoggedIn && isAuthPage) {
    return redirectWithCookies(request, response, "/dashboard");
  }
  return response;
}

/** Redirects, keeping any refreshed session cookies. */
function redirectWithCookies(request: NextRequest, response: NextResponse, path: string) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

// Only these pages need a session check. The landing page stays fully static.
export const config = {
  matcher: ["/dashboard/:path*", "/login", "/signup"],
};
