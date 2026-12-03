"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

/** Copies text, falling back to selecting it when the Clipboard API is unavailable. */
function useCopy(value: string) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (fallbackTarget?: HTMLElement | null) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard access (old browser, insecure context): select the text so it can be copied by hand.
      if (fallbackTarget) {
        const range = document.createRange();
        range.selectNodeContents(fallbackTarget);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    }
  };
  return { copied, copy };
}

/** A read-only value in monospace with a Copy button beside it. */
export function CopyField({
  value,
  label,
  size = "md",
  mono = true,
  className,
}: {
  value: string;
  /** Monospace for addresses and commands; false for sentences such as prompts. */
  mono?: boolean;
  /** Names what is copied, for the button's accessible name ("Copy connector address"). */
  label: string;
  size?: "md" | "lg";
  className?: string;
}) {
  const { copied, copy } = useCopy(value);
  const textRef = useRef<HTMLElement>(null);

  return (
    <div
      className={cn(
        "flex items-stretch overflow-hidden rounded-md border border-line-strong bg-surface",
        size === "lg" && "rounded-lg shadow-sm",
        className
      )}
    >
      <code
        ref={textRef}
        className={cn(
          "flex min-w-0 flex-1 items-center px-4 text-ink",
          mono ? "break-all font-mono" : "break-words font-sans",
          size === "lg" ? "py-4 text-base sm:text-lg" : "py-3 text-sm"
        )}
      >
        {value}
      </code>
      <button
        type="button"
        onClick={() => void copy(textRef.current)}
        aria-label={copied ? `${label} copied` : `Copy ${label}`}
        className={cn(
          "inline-flex shrink-0 items-center gap-2 border-l border-line-strong px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          copied ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink hover:bg-line",
          size === "lg" && "px-5 text-base"
        )}
      >
        {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        <span>{copied ? "Copied" : "Copy"}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? `${label} copied to the clipboard` : ""}
      </span>
    </div>
  );
}

/** A small icon button that copies a value (for example prompts). */
export function CopyIconButton({ value, label }: { value: string; label: string }) {
  const { copied, copy } = useCopy(value);
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      title={copied ? "Copied" : "Copy"}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 pointer-coarse:h-11 pointer-coarse:w-11",
        copied ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink-muted hover:border-ink hover:text-ink"
      )}
    >
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}
