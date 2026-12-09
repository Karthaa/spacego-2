/**
 * SpaceGo's fees, payment and cancellation terms, in one place. The /fees
 * page, the add-a-space form, host settings, the terms page, the booking panel
 * and the MCP server all read from here, so they can't drift apart.
 *
 * The numbers match the database: spacego_create_booking adds a service fee of
 * round(base x 0.10) to the host's price, and pricing.ts does the same.
 *
 * Payment today: SpaceGo takes no payment. The guest pays the host the booking
 * total, and SpaceGo bills the host for its service fees once a month.
 */
import { bookingPrice } from "./pricing.ts";
import { CANCELLATION_POLICIES } from "./cancellation.ts";

/** Paid by the guest, on top of the host's price. Must match pricing.ts. */
export const SERVICE_FEE_PERCENT = 10;
/** Taken from the host's price. */
export const HOST_COMMISSION_PERCENT = 0;
/** Days a host has to pay the monthly service fee statement. */
export const STATEMENT_DUE_DAYS = 15;
/** Days a host has to refund a guest after a cancellation. */
export const REFUND_DAYS = 7;
/** Notice SpaceGo gives hosts before fees or payment terms change. */
export const CHANGE_NOTICE_DAYS = 30;
/** Hours after a booking ends to report a problem to SpaceGo. */
export const REPORT_PROBLEM_HOURS = 48;

export const TERMS_UPDATED = "9 December 2026";

/** One line for guests, next to the price and in AI assistant answers. */
export const GUEST_PAYMENT_NOTE = `No online payment on SpaceGo yet. You pay the host the total shown, which includes SpaceGo's ${SERVICE_FEE_PERCENT}% service fee, at the space or as you agree with them.`;

/** A worked example with real rounding, so the page can't show sums that don't add up. */
export function feeExample(hostPrice: number) {
  const { base, fee, total } = bookingPrice("meeting_room", "hourly", hostPrice, 1, 1);
  return { hostPrice: base, serviceFee: fee, guestPays: total, hostKeeps: base, hostCommission: Math.round((base * HOST_COMMISSION_PERCENT) / 100) };
}

export type TermsGroup = { id: string; title: string; points: string[] };

/** The host's side of the deal, as ticked points. */
export const HOST_TERMS: readonly TermsGroup[] = [
  {
    id: "fees",
    title: "Fees and brokerage",
    points: [
      "Listing is free. No joining fee, no monthly fee and no charge for the SpaceGo review.",
      `0% brokerage from hosts. You keep 100% of the price you set.`,
      `Guests pay a ${SERVICE_FEE_PERCENT}% SpaceGo service fee on top of your price, and see it before they book.`,
      "No fee at all on bookings that are declined or cancelled.",
    ],
  },
  {
    id: "payment",
    title: "Getting paid",
    points: [
      `The guest pays you the booking total shown in SpaceGo: your price plus the ${SERVICE_FEE_PERCENT}% service fee.`,
      "Collect it at the space or before the start, by UPI, bank transfer, card or cash, as you agree with the guest. Give them a receipt.",
      `At the start of each month SpaceGo sends you a statement of the service fees on last month's completed bookings. Pay it within ${STATEMENT_DUE_DAYS} days by UPI or bank transfer.`,
      "Charge only the price shown in SpaceGo. Agree any extras, such as catering or equipment, with the guest in writing before the booking.",
      `When online payment arrives, guests will pay SpaceGo when they book and SpaceGo will pay you your price after the booking. We'll tell you at least ${CHANGE_NOTICE_DAYS} days before that changes.`,
    ],
  },
  {
    id: "cancellations",
    title: "Cancellations and refunds",
    points: [
      "Choose Flexible, Moderate or Strict for each listing. Guests see it next to your price before they book.",
      `If a guest cancels in time, refund everything they paid within ${REFUND_DAYS} days.`,
      `If a guest cancels late or doesn't arrive, you may keep up to what your policy allows from your price. Refund the rest, and always the service fee, within ${REFUND_DAYS} days.`,
      `If you cancel a confirmed booking, refund everything the guest paid within ${REFUND_DAYS} days. Cancelling often can pause your listing.`,
    ],
  },
  {
    id: "records",
    title: "Taxes, records and changes",
    points: [
      "You're responsible for taxes on what you charge, including GST if you're registered.",
      "SpaceGo's monthly statement lists every booking it bills, so you can check it against your own records.",
      `If our fees or these terms change, we'll tell you at least ${CHANGE_NOTICE_DAYS} days before. Bookings already confirmed keep the terms they were made under.`,
    ],
  },
];

/** The guest's side, as ticked points. */
export const GUEST_TERMS: readonly TermsGroup[] = [
  {
    id: "guest-price",
    title: "What you pay",
    points: [
      `The host's price plus a ${SERVICE_FEE_PERCENT}% SpaceGo service fee. You see both, and the total, before you book.`,
      "No other SpaceGo charges. Agree any extras, such as catering or equipment, with the host before the booking.",
    ],
  },
  {
    id: "guest-payment",
    title: "How you pay",
    points: [
      "SpaceGo doesn't take payment online yet. You pay the host the total shown in SpaceGo.",
      "Pay at the space or before the start, by UPI, bank transfer, card or cash, as you agree with the host. Ask for a receipt.",
      "Never pay more than the total shown in your booking. If anyone asks you to, tell SpaceGo.",
    ],
  },
  {
    id: "guest-cancellations",
    title: "Cancelling",
    points: [
      "Cancel from Your bookings at any time before the start.",
      `Cancel within the free window of the host's policy and you get back everything you paid within ${REFUND_DAYS} days.`,
      "Cancel later, or don't arrive, and the host may keep part or all of their price, as their policy says. The service fee is always refunded.",
      `If the host cancels, you get back everything you paid within ${REFUND_DAYS} days.`,
      `If something goes wrong, tell SpaceGo within ${REPORT_PROBLEM_HOURS} hours of the booking ending and we'll help sort it out.`,
    ],
  },
];

/** Rows for the cancellation table: free window and what a late cancellation can cost. */
export const CANCELLATION_TABLE = CANCELLATION_POLICIES.map((p) => ({
  id: p.id,
  label: p.label,
  freeUntil: p.freeUntil,
  lateCharge: p.lateCharge,
}));

/** The short version a host agrees to when they add a space. */
export const HOST_SUMMARY: readonly string[] = [
  `Free to list, and 0% brokerage: you keep 100% of the price you set.`,
  `Guests pay a ${SERVICE_FEE_PERCENT}% SpaceGo service fee on top of your price, shown before they book.`,
  `The guest pays you the booking total. SpaceGo bills you its service fees once a month, due within ${STATEMENT_DUE_DAYS} days. No fee on declined or cancelled bookings.`,
  `You honour the cancellation policy you choose, and refund guests within ${REFUND_DAYS} days when it says so.`,
];
