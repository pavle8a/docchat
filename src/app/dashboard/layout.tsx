import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { leaveDemoToSignUp, logOut } from "../(auth)/actions";
import { MobileNav, SidebarNav } from "./nav";

/**
 * The logged-in app shell: a sidebar on desktop, a top bar with tabs on mobile.
 * It fills the screen exactly and only the page area (<main>) scrolls, so the
 * chat can keep its message box at the bottom.
 * The parts that need the user (their email) load inside <Suspense>, so the
 * rest of the page shows instantly.
 */
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex h-dvh">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface md:flex">
        <div className="flex h-14 items-center border-b border-line px-4">
          <Logo />
        </div>
        <SidebarNav />
        <div className="border-t border-line p-3">
          <Suspense fallback={<AccountSkeleton />}>
            <Account />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (mobile) */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 md:hidden">
          <Logo />
          <form action={logOut}>
            <button type="submit" className={`${buttonClass("ghost", "sm")} max-sm:h-10`}>
              Log out
            </button>
          </form>
        </header>
        <MobileNav />
        <Suspense fallback={null}>
          <DemoBanner />
        </Suspense>

        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

/** The logged-in user's email and a log-out button. Also checks the session. */
async function Account() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="min-w-0 truncate text-sm text-ink-2" title={user.email}>
        {user.email}
      </p>
      <form action={logOut}>
        <button type="submit" className={buttonClass("ghost", "sm")}>
          Log out
        </button>
      </form>
    </div>
  );
}

function AccountSkeleton() {
  return <div className="h-8 animate-pulse rounded-md bg-line motion-reduce:animate-none" />;
}

/** Shown only in the shared demo account: what it is and how to get your own. */
async function DemoBanner() {
  const user = await getCurrentUser();
  if (!user.isDemo) return null;
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-2 sm:px-6">
      {/* Phones get the short version, so the chat keeps its room. */}
      <p className="min-w-0 text-sm text-ink-2">
        <span className="font-medium text-ink">Demo account</span>
        <span className="sm:hidden"> · read-only</span>
        <span className="max-sm:hidden">
          . Ask about Harbor Lane Property Management&apos;s documents. Uploads and billing are turned off.
        </span>
      </p>
      <form action={leaveDemoToSignUp} className="shrink-0">
        <button type="submit" className={`${buttonClass("secondary", "sm")} max-sm:h-10`}>
          <span className="sm:hidden">Sign up</span>
          <span className="max-sm:hidden">Create your own account</span>
        </button>
      </form>
    </div>
  );
}
