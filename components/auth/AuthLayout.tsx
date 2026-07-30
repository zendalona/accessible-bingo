import Link from "next/link";

/**
 * Page chrome shared by every auth screen. Matches the home screen's header so
 * signing in does not feel like a different site.
 */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-dvh">
      <header className="flex justify-between items-center px-8 py-2.5 border-b-3 border-ink shrink-0">
        <span className="font-extrabold text-xl tracking-[0.04em]">BINGO</span>
        <Link href="/how-to-play" className="text-base">
          How to play
        </Link>
      </header>
      <main className="w-full max-w-120 mx-auto px-6 py-8 flex-1 flex flex-col justify-center">
        {children}
      </main>
    </div>
  );
}
