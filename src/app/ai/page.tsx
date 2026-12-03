import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { siteOrigin } from "@/lib/site";
import { ArrowRight, Bot, LockKeyhole, Sparkles, SquareTerminal } from "lucide-react";
import { CopyField, CopyIconButton } from "@/components/ui/CopyField";

export const metadata: Metadata = {
  title: "Book with AI",
  description:
    "Find and book spaces in Kochi from Claude, ChatGPT or any assistant that supports MCP. Add the SpaceGo connector, ask in your own words, and confirm on SpaceGo.",
  alternates: { canonical: "/ai" },
};

const BUTTON_BASE =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-base font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const PRIMARY = `${BUTTON_BASE} bg-accent text-accent-ink hover:bg-accent-hover`;
const OUTLINE = `${BUTTON_BASE} border border-line-strong bg-surface text-ink hover:bg-surface-muted`;

const EXAMPLES = [
  "Find a meeting room for 6 people near Infopark next Tuesday from 10 to 12.",
  "What's the cheapest coworking desk in Kakkanad for a day this week?",
  "I need a hall for 200 guests in Edappally on a Saturday. What's available, and how much?",
  "Is the boardroom you found free on Friday at 3 PM for two hours? Give me the booking link.",
];

const TOOLS = [
  { name: "search_spaces", what: "Finds published spaces near an area, with prices, capacity and distance." },
  { name: "get_space", what: "Shows a space's details, opening hours, house rules and what SpaceGo checked." },
  { name: "check_availability", what: "Checks a time against opening hours, capacity and confirmed bookings." },
  { name: "get_quote", what: "Works out the price exactly as SpaceGo charges it, service fee included." },
  { name: "create_booking_link", what: "Makes a link that opens the booking on SpaceGo, already filled in." },
];


export default function BookWithAiPage() {
  const server = `${siteOrigin()}/mcp`;
  const claudeCode = `claude mcp add --transport http spacego ${server}`;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />

      <main id="main" className="flex-1">
        {/* Hero: what it is, and the one thing to copy */}
        <section aria-labelledby="ai-heading" className="border-b border-line bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Book with AI
            </p>
            <h1 id="ai-heading" className="mt-3 max-w-3xl font-display text-5xl leading-[1.05] text-ink sm:text-6xl">
              Book a space from your AI assistant
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-ink-muted">
              Ask Claude, ChatGPT or any assistant that supports MCP for a space in Kochi, in your own words. It searches
              SpaceGo, checks the time and the price, and hands you a link with the booking filled in. You confirm it on
              SpaceGo, so nothing is booked without you.
            </p>

            <div className="mt-10 max-w-3xl">
              <h2 className="text-sm font-semibold text-ink">1. Copy the SpaceGo connector address</h2>
              <CopyField value={server} label="connector address" size="lg" className="mt-3" />
              <p className="mt-3 text-sm text-ink-muted">No account or key needed to search.</p>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          {/* Setup per assistant */}
          <section aria-labelledby="setup-heading">
            <h2 id="setup-heading" className="text-sm font-semibold text-ink">2. Add it to your assistant</h2>
            <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <li className="flex min-w-0 flex-col rounded-lg border border-line bg-surface p-5">
                <Bot className="h-6 w-6 text-accent" aria-hidden="true" />
                <h3 className="mt-3 text-base font-semibold text-ink">Claude</h3>
                <p className="mt-1 text-sm text-ink-muted">Web, desktop and mobile</p>
                <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-base text-ink-muted marker:text-ink-subtle">
                  <li>Open Settings, then Connectors.</li>
                  <li>Choose Add custom connector.</li>
                  <li>Name it SpaceGo and paste the address.</li>
                  <li>Turn it on in a chat from the tools menu.</li>
                </ol>
              </li>
              <li className="flex min-w-0 flex-col rounded-lg border border-line bg-surface p-5">
                <Bot className="h-6 w-6 text-accent" aria-hidden="true" />
                <h3 className="mt-3 text-base font-semibold text-ink">ChatGPT and others</h3>
                <p className="mt-1 text-sm text-ink-muted">Any assistant with MCP support</p>
                <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-base text-ink-muted marker:text-ink-subtle">
                  <li>
                    Find custom connectors, apps or MCP servers in its settings. In ChatGPT this sits under developer
                    mode.
                  </li>
                  <li>Add the address as a remote MCP server over HTTP.</li>
                </ol>
              </li>
              <li className="flex min-w-0 flex-col rounded-lg border border-line bg-surface p-5">
                <SquareTerminal className="h-6 w-6 text-accent" aria-hidden="true" />
                <h3 className="mt-3 text-base font-semibold text-ink">Claude Code</h3>
                <p className="mt-1 text-sm text-ink-muted">Run this once in a terminal</p>
                <CopyField value={claudeCode} label="Claude Code command" className="mt-4" />
              </li>
            </ul>
          </section>

          {/* Example prompts */}
          <section aria-labelledby="examples-heading" className="mt-14">
            <h2 id="examples-heading" className="text-sm font-semibold text-ink">3. Ask for what you need</h2>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {EXAMPLES.map((e) => (
                <li
                  key={e}
                  className="flex items-start justify-between gap-3 rounded-lg border border-line bg-surface py-3 pl-4 pr-3"
                >
                  <p className="text-base text-ink">&ldquo;{e}&rdquo;</p>
                  <CopyIconButton value={e} label="this example" />
                </li>
              ))}
            </ul>
          </section>

          {/* Tools and privacy */}
          <div className="mt-14 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
            <section aria-labelledby="tools-heading">
              <h2 id="tools-heading" className="text-xl font-semibold text-ink">What the assistant can do</h2>
              <dl className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
                {TOOLS.map((t) => (
                  <div key={t.name} className="px-5 py-4 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-4">
                    <dt className="font-mono text-sm text-ink">{t.name}</dt>
                    <dd className="mt-1 text-base text-ink-muted sm:mt-0">{t.what}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section aria-labelledby="privacy-heading" className="self-start rounded-lg border border-line bg-surface-muted p-5">
              <LockKeyhole className="h-6 w-6 text-accent" aria-hidden="true" />
              <h2 id="privacy-heading" className="mt-3 text-base font-semibold text-ink">What it can&apos;t do</h2>
              <p className="mt-2 text-base text-ink-muted">
                It can&apos;t book, pay or see your account: you send the booking yourself on SpaceGo. It sees only what
                any visitor sees, with locations shown to about 500 m and street addresses kept private until a host
                confirms.
              </p>
            </section>
          </div>

          <div className="mt-14 flex flex-col gap-3 sm:flex-row">
            <Link href="/discover" className={PRIMARY}>
              Search on the website
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/auth/register" className={OUTLINE}>
              Create an account
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
