/**
 * Cancellation policies a host can pick for a listing. SpaceGo does not take
 * payment today, so the policy is what the host agrees to honour; it is shown
 * next to the price so a guest knows before they book. A late charge is a
 * share of the host's price only: the service fee is always refunded.
 */
export type CancellationPolicy = "flexible" | "moderate" | "strict";

export const CANCELLATION_POLICIES: readonly {
  id: CancellationPolicy;
  label: string;
  summary: string;
  /** Free cancellation until this long before the start. */
  freeUntil: string;
  hoursFree: number;
  /** What the host may keep from their price after that, or if the guest doesn't arrive. */
  lateCharge: string;
  latePercent: number;
}[] = [
  {
    id: "flexible",
    label: "Flexible",
    summary: "Free cancellation up to 24 hours before the start. After that, the host may charge half the price.",
    freeUntil: "24 hours before the start",
    hoursFree: 24,
    lateCharge: "Up to half the host's price",
    latePercent: 50,
  },
  {
    id: "moderate",
    label: "Moderate",
    summary: "Free cancellation up to 3 days before the start. After that, the host may charge half the price.",
    freeUntil: "3 days before the start",
    hoursFree: 72,
    lateCharge: "Up to half the host's price",
    latePercent: 50,
  },
  {
    id: "strict",
    label: "Strict",
    summary: "Free cancellation up to 7 days before the start. After that, the host may charge the full price.",
    freeUntil: "7 days before the start",
    hoursFree: 168,
    lateCharge: "Up to the host's full price",
    latePercent: 100,
  },
];

export function isCancellationPolicy(value: unknown): value is CancellationPolicy {
  return value === "flexible" || value === "moderate" || value === "strict";
}

export function cancellationPolicyInfo(value: unknown) {
  return CANCELLATION_POLICIES.find((p) => p.id === value) ?? null;
}
