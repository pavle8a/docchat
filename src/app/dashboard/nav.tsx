"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard/chat", label: "Chat" },
  { href: "/dashboard", label: "Documents" },
  { href: "/dashboard/plan", label: "Plan" },
];

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** The app's pages, in the sidebar (desktop). The current page is highlighted. */
export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="flex-1 space-y-1 p-3">
      {LINKS.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-9 items-center rounded-md px-3 text-sm ${focus} ${
              active ? "bg-white font-medium text-ink ring-1 ring-line" : "text-ink-2 hover:bg-white hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** The same links as tabs under the top bar (mobile). */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-4 border-b border-line px-4 md:hidden">
      {LINKS.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-10 items-center border-b-2 text-sm ${focus} ${
              active ? "border-accent font-medium text-ink" : "border-transparent text-ink-2"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
