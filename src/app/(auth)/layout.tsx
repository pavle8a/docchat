import { Logo } from "@/components/logo";

/** Shared frame for /login and /signup: a slim header and a narrow form column. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-4 sm:px-6">
          <Logo />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6 lg:py-24">
        <div className="max-w-sm">{children}</div>
      </main>
    </>
  );
}
