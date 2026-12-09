# SpaceGo playbooks for Claude

Each folder is a skill: a written playbook that Claude Code loads when working in this repository. Each one follows the same loop:

- **Playbook:** `SKILL.md` gives the purpose, when to use it, inputs, steps, decisions as "if X, then Y", a definition of done, edge cases, and two test runs (one routine, one that should stop).
- **Toolbox:** `files/` holds approved, reusable templates, each with one filled-in example. `files/INDEX.md` lists them.
- **Proof:** before handing off, run every check in the definition of done and give one line each with Pass, Fail or Unverified and the evidence. If more than two checks fail on the first pass, stop and say which step caused it.

| Skill | Job |
| --- | --- |
| [spacego-ship-change](spacego-ship-change/SKILL.md) | Take any change from branch to verified on the live site |
| [spacego-enquiry-triage](spacego-enquiry-triage/SKILL.md) | Sort new "Ask SpaceGo" requests and draft replies (drafts only) |
| [spacego-directory-refresh](spacego-directory-refresh/SKILL.md) | Re-check the "Not on SpaceGo yet" venues and draft SQL (drafts only) |
| [spacego-design](spacego-design/SKILL.md) | Apply the design system (type roles, motion recipes, no stock photos) to any page |

When a run shows the playbook missed something, fix the playbook first, then run it again. Save only approved, reusable files here: no secrets, tokens, personal data or one-off outputs.
