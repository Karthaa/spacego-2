"use client";

import React, { useEffect, useState, useMemo, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarX,
  Check,
  Clock,
  ExternalLink,
  Grid2x2,
  Heart,
  Info,
  MapPin,
  Share2,
  Users,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { Badge, VerificationBadge, BookingStatusBadge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SafeImage } from "@/components/ui/SafeImage";
import { SpacePlan } from "@/components/brand/SpacePlan";
import { CountUp, MaskRise, Reveal } from "@/components/motion/Motion";
import { display1Class, sectionHeadingClass } from "@/components/ui/Heading";
import { SpaceLocationSection } from "@/components/discover/SpaceLocationSection";
import { SpaceReviews } from "@/components/reviews/SpaceReviews";
import { ReportListing } from "@/components/trust/ReportListing";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { SpaceGoStore } from "@/lib/data/store";
import { useSpaceGoVersion } from "@/context/SpaceGoDataProvider";
import { capacityLabel, categoryLabel, categoryNoun } from "@/lib/categories";
import { cancellationPolicyInfo } from "@/lib/cancellation";
import { bookingPrice, isWholeVenue } from "@/lib/pricing";
import { openingHoursProblems, parseClock, parseStart } from "@/lib/mcp/booking-rules";
import { Booking, Space } from "@/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { headlinePrice } from "@/components/common/SpaceCard";
import { DemandRequestModal } from "@/components/common/DemandRequestModal";
import { DIRECTORY_LABEL, directoryDescription, directorySource, isDirectoryListing, venueNoun, shortPlace } from "@/lib/directory";

type DurationType = "hourly" | "daily" | "monthly";

const DURATION_LABEL: Record<DurationType, { option: string; unit: string; units: string; max: number }> = {
  hourly: { option: "By the hour", unit: "hour", units: "hours", max: 12 },
  daily: { option: "By the day", unit: "day", units: "days", max: 30 },
  monthly: { option: "By the month", unit: "month", units: "months", max: 36 },
};

/** Amenities shown before "Show all": enough to scan, short enough to reach the rest. */
const AMENITIES_SHOWN = 10;

function availableDurations(space: Space): DurationType[] {
  return (["hourly", "daily", "monthly"] as const).filter((d) => Boolean(space.pricing[d]));
}

type SearchParams = Record<string, string | string[] | undefined>;

/** A booking filled in from a link, for example one an AI assistant made with the SpaceGo MCP server. */
interface BookingPrefill {
  date?: string;
  time?: string;
  duration?: DurationType;
  units?: number;
  people?: number;
  fromAi: boolean;
}

function readPrefill(sp: SearchParams): BookingPrefill {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const date = one("date");
  const time = parseClock(one("time")) ?? undefined;
  const duration = one("duration");
  const units = Number(one("units"));
  const people = Number(one("people"));
  return {
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
    time,
    duration: duration === "hourly" || duration === "daily" || duration === "monthly" ? duration : undefined,
    units: Number.isInteger(units) && units >= 1 ? units : undefined,
    people: Number.isInteger(people) && people >= 1 && people <= 10000 ? people : undefined,
    fromAi: one("from") === "ai",
  };
}

export default function SpaceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id: spaceId } = use(params);
  const prefill = readPrefill(use(searchParams));
  const router = useRouter();
  const { user } = useAuth();
  const { success, error } = useToast();
  const dataVersion = useSpaceGoVersion();

  // Derived from the store snapshot; re-read whenever the store changes.
  const space = useMemo(() => {
    void dataVersion;
    return SpaceGoStore.getSpaceById(spaceId);
  }, [spaceId, dataVersion]);

  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const [isSavingFavourite, setIsSavingFavourite] = useState(false);
  const [askOpen, setAskOpen] = useState(false);

  const isFavorited = useMemo(() => {
    void dataVersion;
    if (!user || !space) return false;
    return SpaceGoStore.getUserFavourites(user.id).includes(space.id);
  }, [user, space, dataVersion]);

  if (!space) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />
        <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-16">
          {/* Same look as <EmptyState>, but the title is this page's h1. */}
          <div className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-line-strong bg-surface px-6 py-12 text-center sm:px-12">
            <span
              aria-hidden="true"
              className="mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-surface-muted text-ink-subtle"
            >
              <Building2 className="h-6 w-6" />
            </span>
            <h1 className="text-lg font-semibold text-ink">This space isn&apos;t available</h1>
            <p className="mt-1.5 max-w-md text-base text-ink-muted">
              It may have been unpublished by the host, or the link may be wrong.
            </p>
            <div className="mt-6">
              <Link href="/spaces" className={buttonClasses()}>
                Browse spaces
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Directory listings have no photos of the venue, so they show its floor plan instead.
  const images = space.images.length > 0 && !isDirectoryListing(space) ? space.images : [];
  // The street address is public only when the host chose to show it; the
  // database also strips it from public reads otherwise.
  const streetAddress = space.location.address_visibility === "exact" ? space.location.address : "";
  const place = [streetAddress, space.location.city, space.location.country].filter(Boolean).join(", ");
  const directory = isDirectoryListing(space);
  const source = directory ? directorySource(space) : null;
  const description = directory ? directoryDescription(space) : space.description;

  const handleFavoriteToggle = async () => {
    if (!user) {
      error("Sign in to save spaces", "Create an account or log in to keep a list of favourites.");
      router.push(`/auth/login?redirect=${encodeURIComponent(`/spaces/${space.id}`)}`);
      return;
    }
    if (isSavingFavourite) return;
    setIsSavingFavourite(true);
    const result = await SpaceGoStore.toggleFavourite(user.id, space.id);
    setIsSavingFavourite(false);

    if (!result.ok) {
      error("Could not update favourites", result.error);
      return;
    }
    success(result.data ? "Saved to your favourites" : "Removed from your favourites");
  };

  const handleShare = async () => {
    const url = window.location.origin + window.location.pathname;
    // Phones get the system share sheet (WhatsApp, Messages, mail); elsewhere copy the link.
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: space.title, text: `${space.title} on SpaceGo`, url });
        return;
      } catch (err) {
        // The person closed the sheet: nothing to report.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      success("Link copied");
    } catch {
      error("Could not copy the link", "Copy it from your browser's address bar instead.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/spaces"
          className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All spaces
        </Link>

        {/* Title */}
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className={display1Class}>
              <MaskRise>{space.title}</MaskRise>
            </h1>
            {/* No ratings: there is no reviews feature yet (stored values are demo data). */}
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-ink-muted">
              {place && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {place}
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" onClick={() => void handleShare()}>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              Share
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleFavoriteToggle()}
              disabled={isSavingFavourite}
              aria-pressed={isFavorited}
            >
              <Heart className={cn("h-4 w-4", isFavorited && "fill-rose-500 text-rose-500")} aria-hidden="true" />
              {isFavorited ? "Saved" : "Save"}
            </Button>
          </div>
        </div>

        {directory && (
          <div
            role="note"
            className="mt-4 flex flex-col gap-3 rounded-md border border-line bg-surface-muted px-4 py-3 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between"
          >
            <p>
              <strong className="font-semibold text-ink">{DIRECTORY_LABEL}.</strong> This is a real{" "}
              {venueNoun(space.category)} in Kochi, but it can&apos;t be booked here yet.
            </p>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => setAskOpen(true)}>
              Ask SpaceGo for this space
            </Button>
          </div>
        )}

        {/* Gallery */}
        <Gallery
          images={images}
          title={space.title}
          onOpen={setGalleryIndex}
          category={space.category}
          figure={space.capacity > 0 ? capacityLabel(space.category, space.capacity) : undefined}
          place={shortPlace(space)}
        />

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_24rem]">
          <div className="min-w-0 space-y-12">
            {/* Summary: the space's own figures first, large, then how booking works. */}
            <section aria-label="Key facts" className="border-b border-line pb-8">
              <p className="text-lg text-ink">
                <span className="font-semibold">{categoryNoun(space.category)}</span>
                {space.owner_name && !directory && <span className="text-ink-muted"> hosted by {space.owner_name}</span>}
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
                {space.capacity > 0 && (
                  <div>
                    <dt className="flex items-center gap-1.5 text-sm text-ink-muted">
                      <Users className="h-4 w-4" aria-hidden="true" />
                      {space.category === "parking" ? "Vehicles" : space.category === "auditorium" ? "Seats" : "Capacity"}
                    </dt>
                    <dd className="mt-1 font-display text-2xl leading-none text-ink">
                      <CountUp text={capacityLabel(space.category, space.capacity)} />
                    </dd>
                  </div>
                )}
                {space.square_feet > 0 && (
                  <div>
                    <dt className="flex items-center gap-1.5 text-sm text-ink-muted">
                      <Grid2x2 className="h-4 w-4" aria-hidden="true" />
                      Area
                    </dt>
                    <dd className="mt-1 font-display text-2xl leading-none text-ink">
                      <CountUp text={`${space.square_feet.toLocaleString("en-IN")} sq ft`} />
                    </dd>
                  </div>
                )}
                {!directory && (
                  <div>
                    <dt className="flex items-center gap-1.5 text-sm text-ink-muted">
                      {space.instant_book ? <Zap className="h-4 w-4" aria-hidden="true" /> : <Clock className="h-4 w-4" aria-hidden="true" />}
                      Booking
                    </dt>
                    <dd className="mt-1 text-base font-medium text-ink">
                      {space.instant_book ? "Instant Book" : "Host confirms each request"}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="mt-5">
                {/* Directory listings never show a verification badge or tier. */}
                {directory ? <Badge variant="neutral">{DIRECTORY_LABEL}</Badge> : <VerificationBadge level={space.verification_level} />}
              </div>
            </section>

            {(space.headline || description) && (
              <Reveal as="section" aria-labelledby="about-heading">
                <h2 id="about-heading" className={sectionHeadingClass}>About this space</h2>
                {space.headline && <p className="mt-3 break-words text-base font-medium text-ink">{space.headline}</p>}
                {description && (
                  <p className="mt-2 whitespace-pre-line break-words text-base leading-relaxed text-ink-muted">{description}</p>
                )}
                {source && (
                  <p className="mt-3 text-sm">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 rounded-sm font-medium text-accent hover:underline"
                    >
                      Where these details come from ({source.host})
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </p>
                )}
              </Reveal>
            )}

            {space.amenities.length > 0 && (
              <Reveal as="section" aria-labelledby="amenities-heading">
                <h2 id="amenities-heading" className={sectionHeadingClass}>What this space offers</h2>
                <p className="mt-1 text-sm text-ink-muted">As listed by the host.</p>
                <ul id="amenities-list" className="mt-4 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  {(showAllAmenities ? space.amenities : space.amenities.slice(0, AMENITIES_SHOWN)).map((item) => (
                    <li key={item} className="flex items-start gap-3 border-b border-line py-3 text-base text-ink">
                      <Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                {space.amenities.length > AMENITIES_SHOWN && (
                  <Button
                    variant="outline"
                    className="mt-5"
                    aria-expanded={showAllAmenities}
                    aria-controls="amenities-list"
                    onClick={() => setShowAllAmenities((v) => !v)}
                  >
                    {showAllAmenities ? "Show fewer" : `Show all ${space.amenities.length}`}
                  </Button>
                )}
              </Reveal>
            )}

            {!directory && <ReviewDetails space={space} />}

            <SpaceLocationSection space={space} />

            {!directory && <SpaceReviews space={space} />}

            {!directory && (
            <Reveal as="section" aria-labelledby="hours-heading">
              <h2 id="hours-heading" className={sectionHeadingClass}>Opening hours and rules</h2>
              {space.operating_hours.open && space.operating_hours.close ? (
                <p className="mt-3 flex items-center gap-2 text-base text-ink">
                  <Clock className="h-5 w-5 text-ink-subtle" aria-hidden="true" />
                  {space.operating_hours.open}&ndash;{space.operating_hours.close}
                  {space.operating_hours.days.length > 0 && (
                    <span className="text-ink-muted">&middot; {space.operating_hours.days.join(", ")}</span>
                  )}
                </p>
              ) : (
                <p className="mt-3 text-base text-ink-muted">Ask the host about opening hours in your booking request.</p>
              )}
              {space.house_rules.length > 0 && (
                <ul className="mt-4 list-disc space-y-1.5 pl-5 text-base text-ink-muted marker:text-ink-subtle">
                  {space.house_rules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              )}
            </Reveal>
            )}

            {!directory && (
            <section aria-labelledby="host-heading" className="flex items-center gap-4 rounded-lg border border-line bg-surface p-6">
              {space.owner_avatar ? (
                <SafeImage
                  src={space.owner_avatar}
                  alt=""
                  width={48}
                  height={48}
                  wrapperClassName="h-12 w-12 shrink-0 rounded-full"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-lg font-semibold text-accent-soft-ink"
                >
                  {(space.owner_name || "H").charAt(0).toUpperCase()}
                </span>
              )}
              <div>
                <h2 id="host-heading" className="font-display text-lg leading-snug text-ink">
                  Hosted by {space.owner_name || "a SpaceGo host"}
                </h2>
                <p className="text-sm text-ink-muted">You can add questions for the host to your booking request.</p>
              </div>
            </section>
            )}

            <div className="-mt-4">
              <ReportListing
                space={space}
                onSignInRequired={() => router.push(`/auth/login?redirect=${encodeURIComponent(`/spaces/${space.id}`)}`)}
              />
            </div>
          </div>

          <div>
            {directory ? (
              <DirectoryPanel space={space} onAsk={() => setAskOpen(true)} />
            ) : (
              <BookingPanel
                space={space}
                prefill={prefill}
                onSignInRequired={() =>
                  // Keep the filled-in booking (date, time, length, people) through sign-in.
                  router.push(`/auth/login?redirect=${encodeURIComponent(`/spaces/${space.id}${window.location.search}`)}`)
                }
              />
            )}
          </div>
        </div>
      </main>

      <MobileBookingBar space={space} onAsk={directory ? () => setAskOpen(true) : undefined} />

      {directory && (
        <DemandRequestModal
          isOpen={askOpen}
          onClose={() => setAskOpen(false)}
          defaultLocation={space.location.landmark || space.location.city}
          defaultCategory={space.category}
          defaultNotes={`Please bring ${space.title} (${space.location.landmark || space.location.city}) to SpaceGo.`}
          title="Ask SpaceGo for this space"
          description={`${space.title} isn't on SpaceGo yet. Tell us what you need and we'll invite the venue to list it. We'll email you when it can be booked.`}
        />
      )}

      {/* Gallery lightbox */}
      <Modal isOpen={galleryIndex !== null} onClose={() => setGalleryIndex(null)} title={space.title} maxWidth="4xl">
        {galleryIndex !== null && images[galleryIndex] && (
          <div className="space-y-4">
            <div className="relative h-[60vh] overflow-hidden rounded-md bg-surface-muted">
              <SafeImage
                fill
                src={images[galleryIndex].url}
                alt={images[galleryIndex].caption || `Photo ${galleryIndex + 1}`}
                sizes="(min-width: 896px) 54rem, 100vw"
                loading="eager"
                className="object-contain"
              />
            </div>
            <p className="text-center text-sm text-ink-muted">
              {images[galleryIndex].caption || `Photo ${galleryIndex + 1}`} &middot; {galleryIndex + 1} of {images.length}
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setGalleryIndex(idx)}
                  aria-label={`Show photo ${idx + 1}`}
                  aria-current={galleryIndex === idx}
                  className={cn(
                    "relative h-16 w-20 shrink-0 overflow-hidden rounded-sm border-2 transition-[opacity,border-color] duration-150",
                    galleryIndex === idx
                      ? "border-accent"
                      : "border-transparent opacity-70 hover:opacity-100 focus-visible:opacity-100"
                  )}
                >
                  <SafeImage fill src={img.url} alt="" sizes="80px" />
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Footer />
    </div>
  );
}

function Gallery({
  images,
  title,
  onOpen,
  category,
  figure,
  place,
}: {
  images: Space["images"];
  title: string;
  onOpen: (index: number) => void;
  category: Space["category"];
  /** "700 seats", "Up to 120 vehicles": shown large beside the plan. */
  figure?: string;
  place?: string;
}) {
  if (images.length === 0) {
    // No photos: the space's floor plan, its size and where it is. Never a stock photo.
    return (
      <div className="mt-6 grid overflow-hidden rounded-lg bg-accent-soft text-accent-soft-ink sm:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col justify-end gap-1 p-6 sm:p-8">
          {figure && (
            <p className="font-display text-4xl leading-none text-ink sm:text-5xl">
              <CountUp text={figure} />
            </p>
          )}
          {place && <p className="text-base text-ink-muted">{place}</p>}
          <p className="sr-only">No photos of {title} yet</p>
        </div>
        <div className="flex items-center justify-center p-4 sm:p-6">
          <SpacePlan category={category} className="h-auto w-full max-w-md" />
        </div>
      </div>
    );
  }

  // Mosaic on md+: a large lead photo plus 4 tiles (2x2), or 1-2 tiles in a
  // 3-column layout when there are fewer photos. Fixed height keeps rows even.
  const rest = images.length >= 5 ? images.slice(1, 5) : images.slice(1, 3);
  const cols = rest.length >= 4 ? "md:grid-cols-4" : rest.length > 0 ? "md:grid-cols-3" : "";
  // Hover dims the photo slightly; focus gets an inset ring (the grid clips outer outlines).
  const tile =
    "relative min-h-0 overflow-hidden bg-surface-muted transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

  return (
    <div className="relative mt-6">
      <div className={cn("grid gap-2 overflow-hidden rounded-lg md:h-[28rem] md:grid-rows-2", cols)}>
        <button
          type="button"
          onClick={() => onOpen(0)}
          className={cn(
            tile,
            "block aspect-[4/3] md:aspect-auto md:h-full md:row-span-2",
            rest.length > 0 && "md:col-span-2"
          )}
          aria-label={`Open photo 1 of ${images.length}: ${images[0].caption || title}`}
        >
          {/* The lead photo is above the fold: load it straight away. */}
          <SafeImage
            fill
            src={images[0].url}
            alt=""
            sizes={rest.length > 0 ? "(min-width: 768px) 50vw, 100vw" : "100vw"}
            loading="eager"
            fetchPriority="high"
          />
        </button>
        {rest.map((img, idx) => (
          <button
            key={`${img.url}-${idx}`}
            type="button"
            onClick={() => onOpen(idx + 1)}
            className={cn(tile, "hidden md:block", rest.length === 1 && "md:row-span-2")}
            aria-label={`Open photo ${idx + 2} of ${images.length}${img.caption ? `: ${img.caption}` : ""}`}
          >
            <SafeImage fill src={img.url} alt="" sizes="25vw" />
          </button>
        ))}
      </div>
      {images.length > 1 && (
        <Button variant="outline" size="sm" className="absolute bottom-3 right-3" onClick={() => onOpen(0)}>
          Show all {images.length} photos
        </Button>
      )}
    </div>
  );
}

/** Only shows facts an admin recorded during a SpaceGo review. */
function ReviewDetails({ space }: { space: Space }) {
  const p = space.passport;
  const facts = [
    p.connectivity_tested_mbps > 0 && `Internet speed measured at ${p.connectivity_tested_mbps} Mbps`,
    p.power_backup_tested && "Backup power available",
    p.fire_safety_inspected && "Fire safety equipment checked",
    p.permitted_use_confirmed && "Use as a workspace confirmed with the owner",
    p.identity_verified && "Host identity checked",
    p.property_authority_verified && "Host's right to list this space confirmed",
  ].filter(Boolean) as string[];

  if (facts.length === 0) return null;

  return (
    <section aria-labelledby="review-heading">
      <h2 id="review-heading" className={sectionHeadingClass}>What SpaceGo checked</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Recorded by the SpaceGo team{p.inspected_at ? ` on ${formatDate(p.inspected_at)}` : ""}. Conditions can change; confirm anything important with the host.
      </p>
      <ul className="mt-4 space-y-2">
        {facts.map((fact) => (
          <li key={fact} className="flex items-start gap-3 text-base text-ink">
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            {fact}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The host's cancellation policy, next to the booking button. */
/**
 * Phones and tablets: the booking panel sits below the details, so keep the
 * price and a way to it on screen. Hidden while the panel itself is in view.
 */
function MobileBookingBar({ space, onAsk }: { space: Space; onAsk?: () => void }) {
  const [panelVisible, setPanelVisible] = useState(false);
  const price = headlinePrice(space);

  useEffect(() => {
    const panel = document.getElementById("book");
    if (!panel || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setPanelVisible(entry.isIntersecting), {
      rootMargin: "0px 0px -20% 0px",
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Room for the bar, so it never covers the end of the page. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-lg backdrop-blur transition-transform duration-200 lg:hidden",
          panelVisible && "pointer-events-none translate-y-full"
        )}
        aria-hidden={panelVisible}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          {onAsk ? (
            <>
              <div className="min-w-0">
                <p className="text-base font-semibold text-ink">{DIRECTORY_LABEL}</p>
                <p className="truncate text-sm text-ink-muted">Can&apos;t be booked here yet</p>
              </div>
              <Button size="lg" onClick={onAsk} tabIndex={panelVisible ? -1 : undefined}>
                Ask for this space
              </Button>
            </>
          ) : (
          <>
          <div className="min-w-0">
            {price ? (
              <p className="text-base text-ink">
                <span className="font-semibold">{formatCurrency(price.amount, space.pricing.currency)}</span>
                <span className="text-ink-muted"> / {price.unit}</span>
              </p>
            ) : (
              <p className="text-base font-semibold text-ink">Ask for a price</p>
            )}
            <p className="truncate text-sm text-ink-muted">
              {space.instant_book ? "Instant Book" : "Host confirms each request"}
            </p>
          </div>
          <a href="#book" tabIndex={panelVisible ? -1 : undefined} className={buttonClasses({ size: "lg" })}>
            {space.instant_book ? "Book now" : "Request to book"}
          </a>
          </>
          )}
        </div>
      </div>
    </>
  );
}

/** Directory listings: no booking form, a way to ask SpaceGo for the venue instead. */
function DirectoryPanel({ space, onAsk }: { space: Space; onAsk: () => void }) {
  return (
    <aside
      id="book"
      aria-labelledby="directory-heading"
      className="scroll-mt-24 rounded-lg border border-line bg-surface p-6 shadow-sm lg:sticky lg:top-24"
    >
      <Badge variant="neutral">{DIRECTORY_LABEL}</Badge>
      <h2 id="directory-heading" className="mt-3 font-display text-2xl leading-tight text-ink">
        Want to use {space.title}?
      </h2>
      <p className="mt-2 text-base text-ink-muted">
        This venue hasn&apos;t joined SpaceGo yet, so there are no prices or bookings here. Ask for it and we&apos;ll
        invite the venue to list it. We&apos;ll email you when you can book.
      </p>
      <Button className="mt-5 w-full" size="lg" onClick={onAsk}>
        Ask SpaceGo for this space
      </Button>
      <Link
        href={`/spaces?category=${space.category}`}
        className="mt-3 flex min-h-11 items-center justify-center rounded-sm text-sm font-medium text-accent hover:underline"
      >
        See more {categoryLabel(space.category).toLowerCase()}
      </Link>
      <p className="mt-4 border-t border-line pt-4 text-sm text-ink-muted">
        Own or manage this venue?{" "}
        <Link href="/owner/spaces/new" className="font-medium text-accent hover:underline">
          List it on SpaceGo
        </Link>{" "}
        and take bookings directly.
      </p>
    </aside>
  );
}

function CancellationNote({ policy }: { policy: Space["cancellation_policy"] }) {
  const info = cancellationPolicyInfo(policy);
  return (
    <p className="flex items-start gap-2 text-sm text-ink-muted">
      <CalendarX className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        {info ? (
          <>
            <span className="font-medium text-ink">{info.label} cancellation.</span> {info.summary}
          </>
        ) : (
          "Ask the host about cancellations before you book."
        )}
      </span>
    </p>
  );
}

function BookingPanel({
  space,
  prefill,
  onSignInRequired,
}: {
  space: Space;
  prefill: BookingPrefill;
  onSignInRequired: () => void;
}) {
  const { user } = useAuth();
  const { success, error } = useToast();
  const durations = availableDurations(space);
  const openingTime = parseClock(space.operating_hours?.open) ?? "09:00";

  const [bookingDate, setBookingDate] = useState(() => {
    if (prefill.date) return prefill.date;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  });
  const [startTime, setStartTime] = useState(prefill.time ?? openingTime);
  const [durationType, setDurationType] = useState<DurationType>(() =>
    prefill.duration && durations.includes(prefill.duration)
      ? prefill.duration
      : durations.includes("daily") ? "daily" : durations[0] ?? "daily"
  );
  const [durationUnits, setDurationUnits] = useState(() =>
    prefill.units ? Math.min(prefill.units, DURATION_LABEL[durationType].max) : 1
  );
  const [seats, setSeats] = useState(prefill.people ?? 1);

  // A link from an AI assistant opens on the booking panel.
  useEffect(() => {
    if (prefill.fromAi) document.getElementById("book")?.scrollIntoView({ block: "start" });
  }, [prefill.fromAi]);
  const [specialRequests, setSpecialRequests] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const unitRate = space.pricing[durationType] ?? 0;
  // Same rule as the database: halls and event venues are hired whole.
  const wholeVenue = isWholeVenue(space.category);
  // What a "seat" is for this type, in the price breakdown.
  const seatNoun = (n: number) =>
    space.category === "parking"
      ? n === 1 ? "vehicle" : "vehicles"
      : wholeVenue
        ? n === 1 ? "guest" : "guests"
        : n === 1 ? "person" : "people";
  const {
    base: baseCost,
    fee: serviceFee,
    total,
    perSeat,
  } = bookingPrice(space.category, durationType, unitRate, durationUnits, seats);
  const currency = space.pricing.currency;
  const label = DURATION_LABEL[durationType];

  if (durations.length === 0) {
    return (
      <aside className="rounded-lg border border-line bg-surface p-6 lg:sticky lg:top-24">
        <p className="text-base text-ink">This host hasn&apos;t set prices yet.</p>
        <p className="mt-1 text-sm text-ink-muted">Check back later or browse other spaces.</p>
      </aside>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingDate) {
      error("Choose a date", "Select the day your booking starts.");
      return;
    }
    if (!user) {
      error("Sign in to book", "Log in or create an account to send a booking request.");
      onSignInRequired();
      return;
    }

    // Local time at the space (IST). Hourly bookings start at the chosen time;
    // daily and monthly ones at the opening time.
    const start = parseStart(`${bookingDate}T${durationType === "hourly" ? startTime : openingTime}`, space.operating_hours);
    if (!start) {
      error("Check the date and time", "Choose a valid start date and time.");
      return;
    }
    const hoursProblem = openingHoursProblems(start, durationType, durationUnits, space.operating_hours)[0];
    if (hoursProblem) {
      error("Outside opening hours", hoursProblem);
      return;
    }

    setIsSubmitting(true);
    try {
      const startIso = start.toISOString();
      // Must match the server's duration rule: hourly = N hours, daily = N
      // days, monthly = N x 30 days (spacego_create_booking).
      const unitMs =
        durationType === "hourly" ? 3600 * 1000 : durationType === "daily" ? 24 * 3600 * 1000 : 30 * 24 * 3600 * 1000;
      const endIso = new Date(new Date(startIso).getTime() + durationUnits * unitMs).toISOString();

      const result = await SpaceGoStore.createBooking({
        space,
        user: { id: user.id, name: user.full_name, email: user.email },
        start_date: startIso,
        end_date: endIso,
        duration_type: durationType,
        duration_units: durationUnits,
        seats,
        total_price: total,
        special_requests: specialRequests,
      });

      if (!result.ok) {
        error("Booking not completed", result.error);
        return;
      }

      // Show what the server actually recorded.
      setConfirmedBooking(result.data);
      success(
        result.data.status === "approved" ? "Booking confirmed" : "Request sent",
        result.data.status === "approved"
          ? "Your access code is ready in your bookings."
          : `We'll let you know when ${space.owner_name || "the host"} responds.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <aside id="book" aria-labelledby="booking-heading" className="scroll-mt-24 rounded-lg border border-line bg-surface p-6 shadow-sm lg:sticky lg:top-24">
        <h2 id="booking-heading" className="sr-only">Book this space</h2>
        {prefill.fromAi && (
          <p className="mb-4 rounded-md bg-surface-muted px-3 py-2 text-sm text-ink">
            Filled in from your AI assistant. Check the details, then send.
          </p>
        )}
        <p className="text-ink">
          <span className="text-2xl font-semibold">{formatCurrency(unitRate, currency)}</span>
          <span className="text-base text-ink-muted"> / {label.unit}{wholeVenue ? ", whole venue" : perSeat ? ` per ${seatNoun(1)}` : ""}</span>
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {durations.length > 1 && (
            <Select
              label="Booking length"
              value={durationType}
              onChange={(e) => {
                setDurationType(e.target.value as DurationType);
                setDurationUnits(1);
              }}
            >
              {durations.map((d) => (
                <option key={d} value={d}>{DURATION_LABEL[d].option}</option>
              ))}
            </Select>
          )}

          <Input
            label="Start date"
            type="date"
            required
            value={bookingDate}
            min={new Date().toISOString().split("T")[0]}
            onChange={(e) => setBookingDate(e.target.value)}
          />

          {durationType === "hourly" && (
            <Input
              label="Start time (Kochi time)"
              type="time"
              required
              step={900}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={label.units.charAt(0).toUpperCase() + label.units.slice(1)}
              type="number"
              inputMode="numeric"
              min={1}
              max={label.max}
              value={durationUnits}
              onChange={(e) => setDurationUnits(Math.min(label.max, Math.max(1, Number(e.target.value) || 1)))}
            />
            <Input
              label={space.category === "parking" ? "Vehicles" : wholeVenue ? "Guests" : "People"}
              type="number"
              inputMode="numeric"
              min={1}
              max={space.capacity || undefined}
              value={seats}
              onChange={(e) => setSeats(Math.max(1, Number(e.target.value) || 1))}
              error={space.capacity && seats > space.capacity ? `Up to ${space.capacity}` : undefined}
            />
          </div>

          <Textarea
            label="Message to the host (optional)"
            rows={3}
            placeholder="Anything the host should know"
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
          />

          <dl className="space-y-2 border-t border-line pt-4 text-base">
            <div className="flex justify-between gap-4 text-ink-muted">
              <dt>
                {formatCurrency(unitRate, currency)} &times; {durationUnits} {durationUnits === 1 ? label.unit : label.units}
                {wholeVenue ? ", whole venue" : perSeat && <> &times; {seats} {seatNoun(seats)}</>}
              </dt>
              <dd className="text-ink">{formatCurrency(baseCost, currency)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-ink-muted">
              <dt className="flex items-center gap-1">
                Service fee (10%)
              </dt>
              <dd className="text-ink">{formatCurrency(serviceFee, currency)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-2 font-semibold text-ink">
              <dt>Estimated total</dt>
              <dd>{formatCurrency(total, currency)}</dd>
            </div>
          </dl>

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
            {space.instant_book ? "Book now" : "Request to book"}
          </Button>

          <p className="flex items-start gap-2 text-sm text-ink-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {space.instant_book
              ? "Instant Book: confirmed as soon as SpaceGo checks the dates are free. No payment is taken on SpaceGo."
              : "The host reviews your request before it's confirmed. The final price is calculated by SpaceGo when you book. No payment is taken on SpaceGo."}
          </p>
          <CancellationNote policy={space.cancellation_policy} />
        </form>
      </aside>

      <Modal
        isOpen={Boolean(confirmedBooking)}
        onClose={() => setConfirmedBooking(null)}
        title={confirmedBooking?.status === "approved" ? "Booking confirmed" : "Request sent"}
        description={
          confirmedBooking?.status === "approved"
            ? "Your booking is confirmed."
            : "The host will review your request. You'll get a notification when they respond."
        }
        maxWidth="md"
      >
        {confirmedBooking && (
          <div className="space-y-5">
            <dl className="space-y-3 text-base">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Reference</dt>
                <dd className="font-mono text-ink">{confirmedBooking.id}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Status</dt>
                <dd><BookingStatusBadge status={confirmedBooking.status} /></dd>
              </div>
              {confirmedBooking.access_code && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Access code</dt>
                  <dd className="font-mono font-semibold text-ink">{confirmedBooking.access_code}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Starts</dt>
                <dd className="text-ink">{formatDate(confirmedBooking.start_date)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Total</dt>
                <dd className="font-semibold text-ink">
                  {formatCurrency(confirmedBooking.total_price, confirmedBooking.currency)}
                </dd>
              </div>
            </dl>
            <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setConfirmedBooking(null)}>
                Close
              </Button>
              <Link href="/dashboard/bookings" className={buttonClasses()}>
                View my bookings
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
