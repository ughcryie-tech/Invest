import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getProvider } from "@/lib/providers";
import { displayCurrency } from "@/lib/service";
import { logout, setCurrency } from "./actions";
import { authMode } from "@/lib/auth";
import { SampleBanner } from "@/components/ui";

export const metadata: Metadata = { title: "Morningstar", description: "Personal investment intelligence" };

const NAV = [
  ["/", "Overview"], ["/markets", "Markets"], ["/portfolio", "Portfolio"],
  ["/watchlists", "Watchlists"], ["/research", "Research"],
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const provider = getProvider();
  const ccy = await displayCurrency();
  return (
    <html lang="en">
      <body className="min-h-screen">
        {provider.isSample && <SampleBanner />}
        <header className="sticky top-0 z-10 border-b border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="text-sm font-bold tracking-[0.2em]">MORNINGSTAR</Link>
            <nav className="flex flex-1 items-center gap-1 overflow-x-auto text-sm">
              {NAV.map(([href, label]) => (
                <Link key={href} href={href} className="rounded-md px-2.5 py-1.5 text-muted hover:bg-raised hover:text-fg">{label}</Link>
              ))}
              <span title="Planned for Phase 3" className="cursor-not-allowed rounded-md px-2.5 py-1.5 text-muted/50">Notifications</span>
              <span title="Planned for Phase 2" className="cursor-not-allowed rounded-md px-2.5 py-1.5 text-muted/50">AI Analyst</span>
            </nav>
            <form action="/research" className="flex gap-2">
              <input name="q" placeholder="Search stocks or ETFs" aria-label="Search" className="field w-44 text-sm" />
            </form>
            <form action={setCurrency} className="flex items-center gap-1 text-xs">
              {["USD", "SGD"].map((c) => (
                <button key={c} name="currency" value={c} className={c === ccy ? "btn !px-2 !py-1 text-xs" : "btn-ghost !px-2 !py-1 text-xs"}>{c}</button>
              ))}
            </form>
            {authMode() === "password" && (
              <form action={logout}><button className="btn-ghost !px-2 !py-1 text-xs">Sign out</button></form>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-xs text-muted">
          Research tool, not financial advice. Analyst and AI views are third-party estimates; forecasts are not facts.
        </footer>
      </body>
    </html>
  );
}
