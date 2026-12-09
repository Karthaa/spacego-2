# SpaceGo's AI agents

SpaceGo uses a few narrow AI agents. Each one has one job, a written definition of done, and a trust stage. This follows a five-step method:

1. **Aim for the outcome.** Write what "done" looks like, not a script of steps.
2. **Give it an identity and context.** Name its one job, what it must never do, and the real examples it learns from.
3. **Equip it with tools, in three layers.** Connect only the tools the job needs. Have it read real history to learn the pattern. Save the recipe as a skill.
4. **Narrow the scope.** Use one specialist per task. Don't build one agent that runs everything.
5. **Trust it in stages.** Stage 1 is drafts only. Stage 2 is reversible, low-risk actions. Stage 3 is running on a schedule unattended.

Before building an agent, the task must pass the **three R test**. It must be **repetitive** (more than once a week or so), **rule-based** (the same input gives the same kind of output), and give a good **return on time** (saves far more time than it takes to build).

| Agent | Job | Trust stage today | Spec |
| --- | --- | --- | --- |
| Booking concierge | Help one person find and book a space through an AI assistant (the MCP server) | Final by design: the person always confirms on SpaceGo | [booking-concierge.md](booking-concierge.md) |
| Enquiry triage | Sort new "Ask SpaceGo" requests and draft replies and venue outreach | 1, drafts only | [enquiry-triage.md](enquiry-triage.md) |
| Directory refresh | Re-check the "Not on SpaceGo yet" venues against their sources each month | 1, drafts only (stays there) | [directory-refresh.md](directory-refresh.md) |

**Playbooks:** each agent's step-by-step recipe, decisions, definition-of-done checks and reusable templates live in [`.claude/skills/`](../../.claude/skills/README.md), where Claude Code loads them. There is also a playbook for shipping any change, [`spacego-ship-change`](../../.claude/skills/spacego-ship-change/SKILL.md). Each playbook follows the same loop: write down how the job is done (playbook), save the reusable files (toolbox), and show the evidence for every check before handing off (proof).

**Left to people:** negotiating prices and terms with venues (not rule-based), and one-off setup such as sign-in providers, domains and keys (not repetitive).

**Later:** once these agents are steady, a summary agent can report each Monday what each of them did. It coordinates them and does not replace them.

## Rules every SpaceGo agent follows

- It never sends a message, books, pays, or runs SQL on its own. People do those things.
- It never invents prices, opening hours, amenities, ratings or reviews. Every fact about a venue needs a source.
- It never weakens row-level security or uses the service key. It reads what an admin or the public can see.
- Database changes are forward-only SQL, run by a person on the test site first and then on production.
- It checks its own work before reporting: dates in Kochi time (IST), links that come from tools, and totals that come from SpaceGo rather than its own arithmetic.

## Spec template

```
AGENT:        <name>
THREE R TEST  Repetitive: <how often>  Rule-based: <same input, same kind of output?>  Return on time: <saved vs build>
OUTCOME       Done means: <what exists when it's finished, by when, in what form>
IDENTITY      You are <role>. Your only job is <job>. Never: <...>
CONTEXT       Learn from: <real examples>. Calibrate: 3 samples, 2 to 3 rounds of feedback
TOOLS         Connect: <only what the job needs>. Pattern: <history to read>. Skill: <name>
SCOPE         In: <...>  Out: <...>
TRUST STAGE   Today: <1/2/3>. Promotion rule: <...>
SELF-CHECK    <what it verifies before reporting>
```
