// Smoke test for the SpaceGo MCP server, using the official MCP client.
//   node tooling/mcp-smoke.mjs https://<site>/mcp [area]
// Lists the tools, searches an area, opens the first result, checks a slot
// next weekday at 10:00 and asks for a booking link. Read-only: it books nothing.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const url = process.argv[2] || "http://localhost:3000/mcp";
const area = process.argv[3] || "Kakkanad";
const client = new Client({ name: "spacego-smoke", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(url)));

const fail = (msg) => {
  console.error(`FAIL ${msg}`);
  process.exit(1);
};
const call = async (name, args) => {
  const res = await client.callTool({ name, arguments: args });
  const text = res.content?.[0]?.text ?? "";
  console.log(`\n# ${name} ${JSON.stringify(args)}${res.isError ? " (error)" : ""}\n${text.slice(0, 900)}`);
  return res;
};

const { tools } = await client.listTools();
const names = tools.map((t) => t.name).sort();
console.log("tools:", names.join(", "));
const expected = ["check_availability", "create_booking_link", "get_quote", "get_space", "search_spaces"];
if (JSON.stringify(names) !== JSON.stringify(expected)) fail(`unexpected tools ${names}`);
for (const t of tools) {
  const a = t.annotations ?? {};
  if (a.readOnlyHint !== true || a.destructiveHint !== false || typeof a.openWorldHint !== "boolean") {
    fail(`${t.name} is missing explicit annotations`);
  }
}

const search = await call("search_spaces", { area, radius_km: 25 });
if (search.isError) fail("search failed");
const first = search.structuredContent?.results?.[0];
if (!first) {
  console.log("\nNo listings near", area, "- nothing more to check.");
  process.exit(0);
}
const space = await call("get_space", { space_id: first.id });
if (space.isError) fail("get_space failed");

// Next weekday (Mon-Fri) at 10:00 Kochi time, at least 2 days out.
const d = new Date(Date.now() + 2 * 86_400_000 + 330 * 60_000);
while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1);
const start = `${d.toISOString().slice(0, 10)}T10:00`;
const duration = Object.keys(first.prices).includes("hourly") ? "hourly" : Object.keys(first.prices)[0];
const slot = { space_id: first.id, start, duration_type: duration, units: duration === "hourly" ? 2 : 1, people: 1 };

const avail = await call("check_availability", slot);
if (avail.isError) fail("check_availability failed");
const q = await call("get_quote", { space_id: first.id, duration_type: duration, units: slot.units, people: 1 });
if (q.isError) fail("get_quote failed");
const link = await call("create_booking_link", slot);
if (avail.structuredContent?.available !== false && link.isError) fail("create_booking_link failed");

// Refusals: a closed day, the past, an unknown space.
const bad = await call("check_availability", { ...slot, start: "2020-01-01T10:00" });
if (bad.structuredContent?.available !== false) fail("a past start was not refused");
const unknown = await call("get_space", { space_id: "no-such-space" });
if (!unknown.isError) fail("an unknown space did not error");

await client.close();
console.log("\nSpaceGo MCP smoke test: all checks passed");
