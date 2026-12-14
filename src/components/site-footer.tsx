import { Logo } from "./logo";

/** Footer shown on public (marketing) pages. */
export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
        <Logo />
        <p>A portfolio demo. Payments run in Stripe test mode; no real charges.</p>
      </div>
    </footer>
  );
}
