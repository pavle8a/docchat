import Link from "next/link";

/** The DocChat wordmark: just the name, set in the heading font. */
export function Logo() {
  return (
    <Link
      href="/"
      className="rounded-sm font-display text-lg font-bold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      DocChat
    </Link>
  );
}
