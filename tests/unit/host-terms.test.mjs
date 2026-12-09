import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingPrice } from "../../src/lib/pricing.ts";
import { CANCELLATION_POLICIES } from "../../src/lib/cancellation.ts";
import {
  CANCELLATION_TABLE,
  GUEST_PAYMENT_NOTE,
  GUEST_TERMS,
  HOST_COMMISSION_PERCENT,
  HOST_SUMMARY,
  HOST_TERMS,
  SERVICE_FEE_PERCENT,
  feeExample,
} from "../../src/lib/host-terms.ts";

test("the service fee in the terms is the fee the pricing code charges", () => {
  for (const rate of [1, 99, 250, 1000, 12345]) {
    const { fee, base } = bookingPrice("meeting_room", "hourly", rate, 1, 1);
    assert.equal(fee, Math.round((base * SERVICE_FEE_PERCENT) / 100));
  }
});

test("the worked example adds up and the host keeps their full price", () => {
  const ex = feeExample(1000);
  assert.deepEqual(ex, { hostPrice: 1000, serviceFee: 100, guestPays: 1100, hostKeeps: 1000, hostCommission: 0 });
  assert.equal(HOST_COMMISSION_PERCENT, 0);
  assert.equal(ex.guestPays, ex.hostKeeps + ex.serviceFee + ex.hostCommission);
});

test("every policy has a free window and a late charge, getting stricter in order", () => {
  assert.equal(CANCELLATION_TABLE.length, 3);
  const hours = CANCELLATION_POLICIES.map((p) => p.hoursFree);
  assert.deepEqual(hours, [24, 72, 168]);
  for (const p of CANCELLATION_POLICIES) {
    assert.ok(p.latePercent > 0 && p.latePercent <= 100);
    assert.match(p.summary, /After that, the host may charge/);
  }
  assert.equal(CANCELLATION_POLICIES.at(-1).latePercent, 100);
});

test("hosts and guests are told the same numbers", () => {
  const all = [...HOST_SUMMARY, ...HOST_TERMS.flatMap((g) => g.points), ...GUEST_TERMS.flatMap((g) => g.points), GUEST_PAYMENT_NOTE];
  for (const line of all) {
    for (const pct of line.match(/\d+% /g) ?? []) {
      assert.ok([`${SERVICE_FEE_PERCENT}% `, `${HOST_COMMISSION_PERCENT}% `, "100% "].includes(pct), `${pct} in "${line}"`);
    }
  }
  assert.ok(HOST_TERMS.flatMap((g) => g.points).some((p) => p.includes("0% brokerage")));
  assert.ok(GUEST_TERMS.flatMap((g) => g.points).some((p) => p.includes("service fee is always refunded")));
});
