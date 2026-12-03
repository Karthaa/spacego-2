import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { siteOrigin } from "@/lib/site";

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

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="block overflow-x-auto rounded-md border border-line bg-surface-muted px-4 py-3 font-mono text-sm text-ink">
      {children}
    </code>
  );
}

export default function BookWithAiPage() {
  const server = `${siteOrigin()}/mcp`;
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-sm font-semibold text-accent">New</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Book a space from your AI assistant</h1>
        <p className="mt-4 text-lg text-ink-muted">
          Ask Claude, ChatGPT or any assistant that supports MCP for a space in Kochi, in your own words. It searches
          SpaceGo, checks the time and the price, and hands you a link with the booking filled in. You confirm it on
          SpaceGo, so nothing is booked without you.
        </p>

        <section aria-labelledby="server-heading" className="mt-10">
          <h2 id="server-heading" className="text-xl font-semibold text-ink">The SpaceGo connector address</h2>
          <p className="mt-2 text-base text-ink-muted">It needs no account or key to search.</p>
          <div className="mt-3">
            <Code>{server}</Code>
          </div>
        </section>

        <section aria-labelledby="setup-heading" className="mt-10">
          <h2 id="setup-heading" className="text-xl font-semibold text-ink">Add it to your assistant</h2>
          <ol className="mt-4 space-y-6">
            <li className="rounded-lg border border-line bg-surface p-5">
              <h3 className="text-base font-semibold text-ink">Claude (web, desktop and mobile)</h3>
              <p className="mt-2 text-base text-ink-muted">
                Open Settings, then Connectors, and choose Add custom connector. Name it SpaceGo and paste the address
                above. Then turn it on in a chat from the tools menu.
              </p>
            </li>
            <li className="rounded-lg border border-line bg-surface p-5">
              <h3 className="text-base font-semibold text-ink">Claude Code</h3>
              <div className="mt-3">
                <Code>claude mcp add --transport http spacego {server}</Code>
              </div>
            </li>
            <li className="rounded-lg border border-line bg-surface p-5">
              <h3 className="text-base font-semibold text-ink">ChatGPT and other assistants</h3>
              <p className="mt-2 text-base text-ink-muted">
                Look for custom connectors, apps or MCP servers in the assistant&apos;s settings (in ChatGPT this sits
                under developer mode), and add the address above as a remote MCP server over HTTP.
              </p>
            </li>
          </ol>
        </section>

        <section aria-labelledby="examples-heading" className="mt-10">
          <h2 id="examples-heading" className="text-xl font-semibold text-ink">Things to ask</h2>
          <ul className="mt-4 space-y-3">
            {EXAMPLES.map((e) => (
              <li key={e} className="rounded-md border-l-2 border-accent bg-surface px-4 py-3 text-base text-ink">
                &ldquo;{e}&rdquo;
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="tools-heading" className="mt-10">
          <h2 id="tools-heading" className="text-xl font-semibold text-ink">What the assistant can do</h2>
          <dl className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
            {TOOLS.map((t) => (
              <div key={t.name} className="px-5 py-4 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-4">
                <dt className="font-mono text-sm text-ink">{t.name}</dt>
                <dd className="mt-1 text-base text-ink-muted sm:mt-0">{t.what}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-base text-ink-muted">
            It can&apos;t book, pay or see your account: you send the booking yourself on SpaceGo. It sees only what any
            visitor sees, with locations shown to about 500 m and street addresses kept private until a host confirms.
          </p>
        </section>

        <div className="mt-12 flex flex-col gap-3 sm:flex-row">
          <Link href="/discover" className={PRIMARY}>
            Search on the website
          </Link>
          <Link href="/auth/register" className={OUTLINE}>
            Create an account
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
