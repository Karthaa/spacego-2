import React from "react";
import { CheckCircle2 } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { CANCELLATION_TABLE, HOST_COMMISSION_PERCENT, SERVICE_FEE_PERCENT, feeExample, type TermsGroup } from "@/lib/host-terms";

/** A list of ticked points. Works in server and client components. */
export function TickList({ points, className }: { points: readonly string[]; className?: string }) {
  return (
    <ul className={cn("space-y-2.5", className)}>
      {points.map((point) => (
        <li key={point} className="flex items-start gap-2.5 text-base leading-relaxed text-ink-muted">
          <CheckCircle2 className="mt-1 h-[1.1rem] w-[1.1rem] shrink-0 text-success" aria-hidden="true" />
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}

/** Each group as a heading and its ticked points. */
export function TermsGroups({
  groups,
  headingLevel = "h3",
  className,
}: {
  groups: readonly TermsGroup[];
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  const Heading = headingLevel;
  return (
    <div className={cn("space-y-6", className)}>
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`terms-${group.id}`}>
          <Heading id={`terms-${group.id}`} className="mb-3 text-lg font-semibold text-ink">
            {group.title}
          </Heading>
          <TickList points={group.points} />
        </section>
      ))}
    </div>
  );
}

/** "Your price ₹1,000 → guest pays ₹1,100 → you keep ₹1,000", from the real pricing code. */
export function FeeExample({ hostPrice = 1000, className }: { hostPrice?: number; className?: string }) {
  const ex = feeExample(hostPrice);
  const rows = [
    { label: "Your price", value: formatCurrency(ex.hostPrice), note: "You set this" },
    { label: `SpaceGo service fee (${SERVICE_FEE_PERCENT}%)`, value: `+ ${formatCurrency(ex.serviceFee)}`, note: "Paid by the guest" },
    { label: "Guest pays", value: formatCurrency(ex.guestPays), note: "Shown before they book" },
    { label: `Brokerage from you (${HOST_COMMISSION_PERCENT}%)`, value: formatCurrency(ex.hostCommission), note: "Nothing taken" },
  ];
  return (
    <div className={cn("overflow-hidden rounded-lg border border-line bg-surface", className)} data-testid="fee-example">
      <p className="border-b border-line bg-surface-muted px-4 py-3 text-sm font-medium text-ink">
        Example: a booking at {formatCurrency(ex.hostPrice)}
      </p>
      <dl className="divide-y divide-line">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4 px-4 py-3">
            <dt>
              <span className="block text-base text-ink">{row.label}</span>
              <span className="block text-sm text-ink-subtle">{row.note}</span>
            </dt>
            <dd className="text-base font-medium tabular-nums text-ink">{row.value}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 bg-success-soft px-4 py-3">
          <dt className="text-base font-semibold text-ink">You keep</dt>
          <dd className="text-lg font-semibold tabular-nums text-ink">{formatCurrency(ex.hostKeeps)}</dd>
        </div>
      </dl>
    </div>
  );
}

/** Flexible, Moderate and Strict side by side. */
export function CancellationTable({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-line bg-surface", className)}>
      <table className="w-full min-w-[30rem] text-left text-base">
        <caption className="sr-only">Cancellation policies</caption>
        <thead className="bg-surface-muted text-sm text-ink">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Policy</th>
            <th scope="col" className="px-4 py-3 font-medium">Free cancellation until</th>
            <th scope="col" className="px-4 py-3 font-medium">Later, or a no-show</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-ink-muted">
          {CANCELLATION_TABLE.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="px-4 py-3 font-semibold text-ink">{row.label}</th>
              <td className="px-4 py-3">{row.freeUntil}</td>
              <td className="px-4 py-3">{row.lateCharge}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-line px-4 py-3 text-sm text-ink-muted">
        The {SERVICE_FEE_PERCENT}% service fee is always refunded when a booking is cancelled.
      </p>
    </div>
  );
}
