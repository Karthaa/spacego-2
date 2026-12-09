import React from "react";
import { cn } from "@/lib/utils";
import type { WorkspaceCategory } from "@/types";

/*
 * Floor plans: SpaceGo's own picture for each type of space, drawn in the
 * same language as the logo (a room outline open at one corner, with a solid
 * block for the part you book). Used where a real photo isn't available, so
 * the site never shows a stock photo as if it were the place.
 *
 * Each plan sits on a 160 x 120 grid. Lines use currentColor; the booked
 * block uses the `block` class so it can take the accent colour.
 * Hovering or focusing the parent `.group` slides the block into place
 * (see .sg-plan rules in globals.css); with reduced motion it stays put.
 */

type PlanProps = { className?: string; title?: string };

const ROOM = "M24 16H136V104H96M72 104H24Z"; // open at the bottom, like the logo

function Frame({ children, className, title }: PlanProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 160 120"
      className={cn("sg-plan", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path d={ROOM} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      {children}
    </svg>
  );
}

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const };

function Coworking(p: PlanProps) {
  const desks = [0, 1, 2];
  return (
    <Frame {...p}>
      {desks.map((i) => (
        <g key={i}>
          <rect x={38 + i * 32} y="34" width="22" height="12" rx="2" {...line} />
          <rect x={38 + i * 32} y="70" width="22" height="12" rx="2" {...line} />
          <rect x={44 + i * 32} y="50" width="10" height="6" rx="2" {...line} />
          <rect x={44 + i * 32} y="86" width="10" height="6" rx="2" {...line} />
        </g>
      ))}
      <rect className="block" x="102" y="70" width="22" height="12" rx="2" />
    </Frame>
  );
}

function PrivateOffice(p: PlanProps) {
  return (
    <Frame {...p}>
      <path d="M80 16V58M80 76V104" {...line} />
      <rect x="36" y="32" width="28" height="14" rx="2" {...line} />
      <rect x="44" y="50" width="12" height="8" rx="2" {...line} />
      <rect x="36" y="72" width="28" height="14" rx="2" {...line} />
      <rect className="block" x="96" y="32" width="28" height="22" rx="2.5" />
      <rect x="104" y="60" width="12" height="8" rx="2" {...line} />
    </Frame>
  );
}

function MeetingRoom(p: PlanProps) {
  const chairs = [52, 72, 92];
  return (
    <Frame {...p}>
      <rect className="block" x="46" y="48" width="68" height="24" rx="12" />
      {chairs.map((x) => (
        <g key={x}>
          <rect x={x} y="34" width="14" height="8" rx="2" {...line} />
          <rect x={x} y="78" width="14" height="8" rx="2" {...line} />
        </g>
      ))}
      <path d="M118 104a14 14 0 0 1 14-14" {...line} />
    </Frame>
  );
}

function TrainingRoom(p: PlanProps) {
  const rows = [46, 64, 82];
  return (
    <Frame {...p}>
      <path d="M48 28H112" {...line} strokeWidth={3} />
      {rows.map((y, r) =>
        [40, 68, 96].map((x, c) =>
          r === 1 && c === 2 ? (
            <rect key={`${x}-${y}`} className="block" x={x} y={y} width="22" height="9" rx="2" />
          ) : (
            <rect key={`${x}-${y}`} x={x} y={y} width="22" height="9" rx="2" {...line} />
          )
        )
      )}
    </Frame>
  );
}

function Studio(p: PlanProps) {
  return (
    <Frame {...p}>
      <path d="M40 30H96Q120 30 120 54V86" {...line} />
      <rect className="block" x="62" y="52" width="26" height="22" rx="2.5" />
      <path d="M44 92l10-14 10 14M54 78V70" {...line} />
      <circle cx="112" cy="94" r="5" {...line} />
    </Frame>
  );
}

function EventSpace(p: PlanProps) {
  const tables: [number, number][] = [
    [50, 62],
    [80, 62],
    [110, 62],
    [65, 88],
    [95, 88],
  ];
  return (
    <Frame {...p}>
      <rect x="52" y="24" width="56" height="16" rx="2" {...line} />
      {tables.map(([x, y], i) =>
        i === 2 ? (
          <circle key={i} className="block" cx={x} cy={y} r="9" />
        ) : (
          <circle key={i} cx={x} cy={y} r="9" {...line} />
        )
      )}
    </Frame>
  );
}

function Auditorium(p: PlanProps) {
  return (
    <Frame {...p}>
      <path d="M56 26H104V34Q80 42 56 34Z" {...line} />
      <path d="M40 56Q80 40 120 56" {...line} />
      <path d="M36 72Q80 54 124 72" {...line} />
      <path d="M34 88Q80 70 126 88" {...line} />
      <path className="block-stroke" d="M58 64Q80 56 102 64" fill="none" strokeWidth="6" strokeLinecap="round" />
    </Frame>
  );
}

function Parking(p: PlanProps) {
  const bays = [36, 60, 84, 108];
  return (
    <Frame {...p}>
      {bays.map((x) => (
        <path key={x} d={`M${x} 24V54M${x} 66V96`} {...line} />
      ))}
      <path d="M132 24V54M132 66V96" {...line} />
      <path d="M30 60H130" {...line} strokeDasharray="6 6" />
      <rect className="block" x="89" y="30" width="14" height="20" rx="3.5" />
      <rect x="41" y="72" width="14" height="20" rx="3.5" {...line} />
    </Frame>
  );
}

const PLANS: Record<WorkspaceCategory, (p: PlanProps) => React.ReactElement> = {
  coworking: Coworking,
  private_office: PrivateOffice,
  meeting_room: MeetingRoom,
  training_room: TrainingRoom,
  studio: Studio,
  event_space: EventSpace,
  auditorium: Auditorium,
  parking: Parking,
};

/** The floor plan for a type of space. Decorative unless `title` is given. */
export function SpacePlan({ category, className, title }: PlanProps & { category: WorkspaceCategory }) {
  const Plan = PLANS[category] ?? Coworking;
  return <Plan className={className} title={title} />;
}
