import { Logo } from "./logo";

/** Footer shown on public (marketing) pages. */
export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo />
        <p>Portfolio demo. Payments run in Stripe test mode, so no real charges are made.</p>
      </div>
    </footer>
  );
}
