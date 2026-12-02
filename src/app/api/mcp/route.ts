import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createSpaceGoMcpServer } from "@/lib/mcp/server";

/**
 * SpaceGo MCP server: https://<site>/api/mcp (Streamable HTTP, stateless).
 *
 * Any MCP client (Claude custom connectors, ChatGPT apps, agents) can search
 * published listings, check a slot and get a pre-filled booking link. Every
 * tool is read-only and needs no sign-in; the guest books on the website.
 * The short address /mcp is rewritten here (next.config.ts).
 */

export const dynamic = "force-dynamic";

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 120;
const MAX_BODY_BYTES = 64 * 1024;
// Best effort per isolate, like /api/geocode: it caps bursts rather than
// enforcing an exact global quota.
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  if (hits.size > 5_000) {
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

// The tools are public and read-only and no cookies are used, so any web
// client may call them.
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

function withHeaders(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function jsonRpcError(status: number, code: number, message: string, extra: Record<string, string> = {}): Response {
  return withHeaders(
    new Response(JSON.stringify({ jsonrpc: "2.0", error: { code, message }, id: null }), {
      status,
      headers: { "Content-Type": "application/json", ...extra },
    })
  );
}

async function handle(request: Request): Promise<Response> {
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (rateLimited(ip)) {
    return jsonRpcError(429, -32000, "Too many requests. Wait a minute and try again.", { "Retry-After": "60" });
  }

  const server = createSpaceGoMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    maxRequestBodySize: MAX_BODY_BYTES,
  });
  try {
    await server.connect(transport);
    return withHeaders(await transport.handleRequest(request));
  } catch {
    return jsonRpcError(500, -32603, "Internal server error");
  } finally {
    // Stateless: nothing outlives the request. JSON responses are complete
    // before handleRequest resolves, so closing here is safe.
    void server.close().catch(() => {});
  }
}

export async function POST(request: Request) {
  return handle(request);
}

/** No server-to-client stream in stateless mode. */
export async function GET() {
  return jsonRpcError(405, -32000, "Method not allowed. Send MCP requests with POST.", { Allow: "POST, OPTIONS" });
}

export async function DELETE() {
  return jsonRpcError(405, -32000, "Method not allowed. This server keeps no sessions.", { Allow: "POST, OPTIONS" });
}

export async function OPTIONS() {
  return withHeaders(new Response(null, { status: 204 }));
}
