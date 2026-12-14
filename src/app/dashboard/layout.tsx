import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { logOut } from "../(auth)/actions";

/**
 * The logged-in app shell: a sidebar on desktop, a top bar on mobile.
 * The parts that need the user (their email) load inside <Suspense>, so the
 * rest of the page shows instantly.
 */
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex min-h-full flex-1">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface md:flex">
        <div className="flex h-14 items-center border-b border-line px-4">
          <Logo />
        </div>
        <nav className="flex-1 p-3">
          <SidebarLink href="/dashboard" label="Documents" active />
        </nav>
        <div className="border-t border-line p-3">
          <Suspense fallback={<AccountSkeleton />}>
            <Account />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (mobile) */}
        <header className="flex h-14 items-center justify-between border-b border-line px-4 md:hidden">
          <Logo />
          <form action={logOut}>
            <button type="submit" className={buttonClass("ghost", "sm")}>
              Log out
            </button>
          </form>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

function SidebarLink({ href, label, active }: { href: string; label: string; active?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-9 items-center rounded-md px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        active ? "bg-white font-medium text-ink ring-1 ring-line" : "text-ink-2 hover:bg-white hover:text-ink"
      }`}
    >
      {label}
    </Link>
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
