/**
 * Cancellation policies a host can pick for a listing. SpaceGo does not take
 * payment today, so the policy is what the host agrees to honour; it is shown
 * next to the price so a guest knows before they book.
 */
export type CancellationPolicy = "flexible" | "moderate" | "strict";

export const CANCELLATION_POLICIES: readonly {
  id: CancellationPolicy;
  label: string;
  summary: string;
}[] = [
  {
    id: "flexible",
    label: "Flexible",
    summary: "Free cancellation up to 24 hours before the start.",
  },
  {
    id: "moderate",
    label: "Moderate",
    summary: "Free cancellation up to 3 days before the start. After that, the host may charge half the price.",
  },
  {
    id: "strict",
    label: "Strict",
    summary: "Free cancellation up to 7 days before the start. After that, the host may charge the full price.",
  },
];

export function isCancellationPolicy(value: unknown): value is CancellationPolicy {
  return value === "flexible" || value === "moderate" || value === "strict";
}

export function cancellationPolicyInfo(value: unknown) {
  return CANCELLATION_POLICIES.find((p) => p.id === value) ?? null;
}
