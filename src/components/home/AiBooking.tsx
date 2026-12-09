import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { CopyField } from "@/components/ui/CopyField";
import { siteOrigin } from "@/lib/site";

const STEPS = [
  {
    title: "Add SpaceGo to your assistant",
    body: "Paste one address into Claude, ChatGPT or any assistant that supports MCP. No account or key needed to search.",
  },
  {
    title: "Ask in your own words",
    body: "It searches SpaceGo, checks the time against opening hours and bookings, and works out the full price.",
  },
  {
    title: "Confirm on SpaceGo",
    body: "You get a link with the booking filled in. Nothing is booked until you send it yourself.",
  },
];

/*
 * Home section for SpaceGo's MCP connector. The conversation on the right is
 * an illustration of the flow, labelled as one, not a real search result.
 */
export function AiBooking() {
  return (
    <section aria-labelledby="ai-heading" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
      <div className="grid grid-cols-1 gap-10 rounded-xl border border-line bg-surface p-6 sm:p-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:p-14">
        <div className="min-w-0">
          <h2 id="ai-heading" className="font-display text-3xl leading-[1.08] text-ink sm:text-[2.6rem]">
            Prefer to ask your AI assistant?
          </h2>
          <p className="mt-3 max-w-xl text-base text-ink-muted sm:text-lg">
            The same spaces, prices and booking rules are available inside Claude, ChatGPT and other assistants that support MCP. Search, check a time and get the price in the chat, then confirm on SpaceGo.
          </p>

          <ol className="mt-8 space-y-6">
            {STEPS.map(({ title, body }, index) => (
              <li key={title} className="flex gap-4">
                <span aria-hidden="true" className="w-5 shrink-0 font-display text-xl leading-6 text-accent tabular-nums">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-ink">{title}</h3>
                  <p className="mt-1 text-base text-ink-muted">{body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8">
            <p className="text-sm font-semibold text-ink">The SpaceGo connector address</p>
            <CopyField value={`${siteOrigin()}/mcp`} label="connector address" className="mt-2" />
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/ai" className={buttonClasses({ variant: "ink", size: "lg" })}>
              Step-by-step setup
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <figure className="flex flex-col justify-center">
          <div className="rounded-lg bg-canvas p-4 sm:p-6" aria-hidden="true">
            <p className="text-sm font-medium text-ink-muted">Example conversation</p>
            <div className="mt-4 space-y-3 text-sm sm:text-base">
              <p className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-ink px-4 py-2.5 text-canvas">
                Find a meeting room for 6 near Infopark next Tuesday, 10 to 12.
              </p>
              <div className="max-w-[92%] rounded-lg rounded-bl-sm border border-line bg-surface px-4 py-3 text-ink">
                <p>
                  I found meeting rooms near Infopark that fit 6. The closest is free on Tuesday from 10:00 to 12:00,
                  and I&apos;ve worked out the price for two hours with the service fee included.
                </p>
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-accent-ink">
                  Open the booking on SpaceGo
                  <ArrowRight className="h-4 w-4" />
                </p>
              </div>
            </div>
          </div>
          <figcaption className="mt-3 text-center text-sm text-ink-subtle">
            An illustration of how a conversation goes. Results depend on what hosts have listed.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
