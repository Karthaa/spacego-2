"use client";

import React, { useMemo } from "react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { HeroSearch } from "@/components/home/HeroSearch";
import { CategoryBrowse } from "@/components/home/CategoryBrowse";
import { FeaturedSpaces } from "@/components/home/FeaturedSpaces";
import { HowItWorks } from "@/components/home/HowItWorks";
import { OwnerCallout } from "@/components/home/OwnerCallout";
import { TrustNotes } from "@/components/home/TrustNotes";
import { AiBooking } from "@/components/home/AiBooking";
import { HomeFaq } from "@/components/home/HomeFaq";
import { SpaceGoStore } from "@/lib/data/store";
import { useSpaceGoReady, useSpaceGoVersion } from "@/context/SpaceGoDataProvider";
import type { WorkspaceCategory } from "@/types";

export default function HomePage() {
  const dataVersion = useSpaceGoVersion();
  const ready = useSpaceGoReady();
  const spaces = useMemo(() => {
    void dataVersion;
    return SpaceGoStore.getPublishedSpaces();
  }, [dataVersion]);
  // Places per type, for the type tiles. Null until the listings have loaded.
  const counts = useMemo(() => {
    if (!ready) return null;
    const out: Partial<Record<WorkspaceCategory, number>> = {};
    for (const space of spaces) out[space.category] = (out[space.category] ?? 0) + 1;
    return out;
  }, [spaces, ready]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />
      <main id="main" className="flex-1">
        <HeroSearch spaces={spaces} />
        <CategoryBrowse counts={counts} />
        <FeaturedSpaces spaces={spaces} loading={!ready} />
        <HowItWorks />
        <TrustNotes />
        <AiBooking />
        <HomeFaq />
        <OwnerCallout />
      </main>
      <Footer />
    </div>
  );
}
