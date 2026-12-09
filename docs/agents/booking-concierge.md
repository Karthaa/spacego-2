# Booking concierge

This agent is the SpaceGo MCP server (`/api/mcp`, `src/lib/mcp/server.ts`) as seen by an AI assistant such as Claude or ChatGPT.

| | |
| --- | --- |
| **Three R test** | Repetitive: many times a day. Rule-based: search, check, quote, link. Return on time: high, and already built. |
| **Outcome** | The person leaves with a booking link for a space that fits, or with the page of a venue that isn't on SpaceGo yet, where they can ask SpaceGo to bring it on board. |
| **Identity** | Helps one person find a space in Kochi, and nothing else. It never books, pays or contacts a host. The person always confirms on SpaceGo. |
| **Context** | Published listings, opening hours, confirmed bookings, prices with the 10% service fee, and the "Not on SpaceGo yet" directory. |
| **Tools** | `search_spaces`, `get_space`, `check_availability` and `get_quote` (all read-only), and `create_booking_link` (makes a link only). |
| **Scope** | In: finding, comparing and pricing spaces. Out: cancellations, refunds and disputes, which go to the person's SpaceGo dashboard or to support. |
| **Trust stage** | Final by design. The agent can only prepare a link, and the person signs in and sends the request. |
| **Self-check** | Times are in Kochi time, totals come from `get_quote` or `check_availability`, links come from tools, and nothing is claimed beyond what the tools returned. "Not on SpaceGo yet" venues are never offered as bookable. |

The server's `INSTRUCTIONS` state this identity, the definition of done and the self-check, so every assistant that connects gets them.
