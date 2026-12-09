---
name: spacego-design
description: Apply SpaceGo's design system (type roles, motion recipes, no stock photos) when changing or redesigning any SpaceGo page or component.
---

# SpaceGo design

**Purpose:** every page looks and moves like the same product, and nothing on
it pretends to be something it isn't.

**When to use this:** any change to how a SpaceGo page looks, reads or moves.
The rules live in `docs/DESIGN_SYSTEM.md`; this is the order to apply them.

## Steps

1. Read `docs/DESIGN_SYSTEM.md` (tokens, type roles, motion) and the page's
   current code before changing anything.
2. Type: use `display1Class`, `display2Class` and `sectionHeadingClass` from
   `src/components/ui/Heading.tsx`. Figures (prices, capacities) use
   `font-display` and tabular numerals. No tracked capitals above headings.
3. Colour: semantic tokens only (`ink`, `surface`, `line`, `accent`...), never
   raw colours. One accent. Status colours only for status.
4. Images: real host photos only. A venue with no photo shows its
   `SpacePlan` floor plan. Never a stock photo that could pass for the place.
5. Motion: only the recipes in `src/components/motion/Motion.tsx` and the
   ones built into `Button`, `SafeImage` and `sg-lift`, on the elements the
   design doc allows. No animation libraries.
6. Data: never invent ratings, availability, counts or quotes. Show a figure
   only if the data has it.

## Accessibility checks

- Keyboard: every control reachable, visible focus ring, dialogs trap focus.
- Contrast passes in light and dark; axe has no serious violations.
- Reduced motion: every recipe off (`prefers-reduced-motion: reduce`).
- Touch targets at least 44 px on touch screens.

## Testing

- `npm run lint`, `npm run typecheck`, `npm run test:unit`.
- `npm run build`, then `npm run test:e2e` (includes axe in light and dark).
- Screenshots at 375, 768 and 1280 px in light and dark for every changed page.
- Report what you measured; never claim a check you didn't run.

## Example from SpaceGo

The space page (`src/app/spaces/[id]/page.tsx`): the title uses
`display1Class` inside `<MaskRise>`; capacity and area are `<CountUp>` figures
in a facts row; sections below the fold are `<Reveal as="section">` with
`sectionHeadingClass` headings; a directory venue shows its floor plan, never
a photo.
