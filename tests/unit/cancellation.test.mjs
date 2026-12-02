import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CANCELLATION_POLICIES,
  cancellationPolicyInfo,
  isCancellationPolicy,
} from "../../src/lib/cancellation.ts";

test("only the three policies are accepted", () => {
  for (const id of ["flexible", "moderate", "strict"]) assert.equal(isCancellationPolicy(id), true);
  for (const bad of ["", "Flexible", "none", null, undefined, 3, "<script>"]) assert.equal(isCancellationPolicy(bad), false);
});

test("every policy has a label and a summary, and unknown values have no info", () => {
  assert.equal(CANCELLATION_POLICIES.length, 3);
  for (const p of CANCELLATION_POLICIES) {
    assert.ok(p.label.length > 0);
    assert.match(p.summary, /Free cancellation up to/);
  }
  assert.equal(cancellationPolicyInfo("strict")?.label, "Strict");
  assert.equal(cancellationPolicyInfo("bogus"), null);
});
