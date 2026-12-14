// Unit tests for the one-retry rule the MCP server uses for database reads
// (src/lib/mcp/retry.ts), so a cold database doesn't fail the first search.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isTransient, withRetry } from "../../src/lib/mcp/retry.ts";

const noWait = () => Promise.resolve();

function sequence(...results) {
  let calls = 0;
  const run = () => Promise.resolve(results[Math.min(calls++, results.length - 1)]);
  return { run, calls: () => calls };
}

test("transient failures: no response, timeouts and 5xx", () => {
  for (const status of [undefined, 0, 408, 500, 502, 503, 504]) assert.equal(isTransient(status), true, String(status));
  for (const status of [200, 400, 401, 403, 404, 409, 429]) assert.equal(isTransient(status), false, String(status));
});

test("success on the first try runs once", async () => {
  const s = sequence({ data: [1], error: null, status: 200 });
  const r = await withRetry(s.run, { sleep: noWait });
  assert.deepEqual(r.data, [1]);
  assert.equal(s.calls(), 1);
});

test("a 503 while the database wakes up is retried once and then succeeds", async () => {
  const s = sequence(
    { data: null, error: { message: "upstream connect error" }, status: 503 },
    { data: [1], error: null, status: 200 }
  );
  const r = await withRetry(s.run, { sleep: noWait });
  assert.equal(r.error, null);
  assert.deepEqual(r.data, [1]);
  assert.equal(s.calls(), 2);
});

test("a dropped connection (status 0) is retried", async () => {
  const s = sequence({ data: null, error: { message: "fetch failed" }, status: 0 }, { data: [], error: null, status: 200 });
  const r = await withRetry(s.run, { sleep: noWait });
  assert.equal(r.error, null);
  assert.equal(s.calls(), 2);
});

test("gives up after the retry and returns the last error", async () => {
  const s = sequence({ data: null, error: { message: "down" }, status: 503 });
  const r = await withRetry(s.run, { sleep: noWait });
  assert.deepEqual(r.error, { message: "down" });
  assert.equal(s.calls(), 2);
});

test("errors that would fail the same way are not retried", async () => {
  const s = sequence({ data: null, error: { code: "PGRST202" }, status: 404 });
  const r = await withRetry(s.run, { sleep: noWait });
  assert.deepEqual(r.error, { code: "PGRST202" });
  assert.equal(s.calls(), 1);
});

test("waits before retrying", async () => {
  const waits = [];
  const s = sequence({ data: null, error: {}, status: 503 }, { data: 1, error: null, status: 200 });
  await withRetry(s.run, { delayMs: 250, sleep: (ms) => (waits.push(ms), Promise.resolve()) });
  assert.deepEqual(waits, [250]);
});

test("a thrown error is passed on, not retried", async () => {
  let calls = 0;
  await assert.rejects(
    withRetry(() => {
      calls++;
      throw new Error("not configured");
    }),
    /not configured/
  );
  assert.equal(calls, 1);
});
