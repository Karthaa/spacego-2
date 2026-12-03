"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { CopyField } from "@/components/ui/CopyField";
import { siteOrigin } from "@/lib/site";
import { cn } from "@/lib/utils";

/*
 * Header shortcut for SpaceGo's MCP connector: one click shows the address and
 * a ready-made prompt for coding agents, each with a Copy button, and a link
 * to the full setup page.
 */
export function ConnectAiButton() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const server = `${siteOrigin()}/mcp`;
  const agentPrompt = `Add the SpaceGo MCP server (remote, HTTP transport, name "spacego") at ${server}. Then use it to find me a meeting room for 6 people in Kochi and give me the booking link.`;

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          "flex h-10 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-sm font-medium transition-colors sm:px-4",
          open
            ? "border-line-strong bg-surface-muted text-ink"
            : "border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink"
        )}
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Connect AI</span>
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Connect SpaceGo to your AI assistant"
          className="fixed inset-x-4 top-16 z-50 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-lg border border-line bg-surface p-4 shadow-md sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[25rem]"
        >
          <p className="text-base font-semibold text-ink">Book from your AI assistant</p>
          <p className="mt-1 text-sm text-ink-muted">
            Add SpaceGo to Claude, ChatGPT or any assistant that supports MCP, then ask for a space in your own words.
          </p>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-subtle">Connector address</p>
          <CopyField value={server} label="connector address" className="mt-1.5" />

          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-subtle">
            Prompt for coding agents (Claude Code, Cursor)
          </p>
          <CopyField value={agentPrompt} label="agent prompt" mono={false} className="mt-1.5" />

          <Link
            href="/ai"
            onClick={() => setOpen(false)}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink underline-offset-4 hover:underline"
          >
            Step-by-step setup for each assistant
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
