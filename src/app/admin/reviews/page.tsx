"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSpaceGoVersion } from "@/context/SpaceGoDataProvider";
import { SpaceGoStore } from "@/lib/data/store";
import { AdminReview } from "@/types";
import { Stars } from "@/components/reviews/SpaceReviews";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { FilterTabs, PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { formatDate } from "@/lib/utils";
import { MessageSquare } from "lucide-react";

type ReviewFilter = "all" | "published" | "hidden";

const MIN_REASON = 10;

export default function AdminReviewsPage() {
  const { success, error } = useToast();
  const dataVersion = useSpaceGoVersion();
  const [reviews, setReviews] = useState<AdminReview[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [hideFor, setHideFor] = useState<AdminReview | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const load = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    SpaceGoStore.getAllReviews().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setReviews(result.data);
        setLoadError(null);
      } else {
        setReviews([]);
        setLoadError(result.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const titles = useMemo(() => {
    void dataVersion;
    const map = new Map<string, string>();
    for (const s of SpaceGoStore.getSpaces()) map.set(s.id, s.title);
    return map;
  }, [dataVersion]);

  const list = reviews ?? [];
  const visible = list.filter((r) => filter === "all" || r.status === filter);
  const filterOptions = (["all", "published", "hidden"] as const).map((value) => ({
    value,
    label: value === "all" ? "All" : value === "published" ? "Showing" : "Hidden",
    count: value === "all" ? list.length : list.filter((r) => r.status === value).length,
  }));

  const setStatus = (id: string, status: AdminReview["status"], moderation_reason: string | null) =>
    setReviews((current) => (current ?? []).map((r) => (r.id === id ? { ...r, status, moderation_reason } : r)));

  const hide = async () => {
    if (!hideFor || busyId) return;
    const text = reason.trim();
    if (text.length < MIN_REASON) {
      error("Add a reason", `Write at least ${MIN_REASON} characters. The guest sees it.`);
      return;
    }
    setBusyId(hideFor.id);
    const result = await SpaceGoStore.moderateReview(hideFor.id, "hide", text);
    setBusyId(null);
    if (!result.ok) {
      error("Could not hide the review", result.error);
      return;
    }
    setStatus(hideFor.id, "hidden", text);
    success("Review hidden", "It's off the listing page. The guest can still see it, with your reason.");
    setHideFor(null);
    setReason("");
  };

  const restore = async (review: AdminReview) => {
    if (busyId) return;
    setBusyId(review.id);
    const result = await SpaceGoStore.moderateReview(review.id, "restore");
    setBusyId(null);
    if (!result.ok) {
      error("Could not show the review again", result.error);
      return;
    }
    setStatus(review.id, "published", null);
    success("Review showing again", "It's back on the listing page.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews"
        description="Every guest review. Hide one that breaks the rules, such as abuse, personal details or spam. You can show it again later."
      />

      {reviews === null ? (
        <Card className="h-40 skeleton-shimmer" aria-hidden="true">
          <span className="sr-only">Loading reviews</span>
        </Card>
      ) : loadError ? (
        <EmptyState
          icon={<MessageSquare />}
          title="Reviews couldn't be loaded"
          description={loadError}
          actionLabel="Try again"
          onAction={load}
        />
      ) : (
        <>
          <FilterTabs label="Filter reviews" value={filter} options={filterOptions} onChange={setFilter} />
          {visible.length === 0 ? (
            <EmptyState
              icon={<MessageSquare />}
              title={list.length === 0 ? "No reviews yet" : "No reviews here"}
              description={
                list.length === 0
                  ? "Guests can review a space after a confirmed booking ends. Their reviews appear here."
                  : "Try another filter."
              }
            />
          ) : (
            <ul className="space-y-3" aria-label="Reviews">
              {visible.map((r) => (
                <li key={r.id}>
                  <Card className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/spaces/${encodeURIComponent(r.space_id)}`} className="font-medium text-ink hover:underline">
                          {titles.get(r.space_id) ?? r.space_id}
                        </Link>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                          <Stars rating={r.rating} />
                          <span>
                            {r.author_name || "Guest"} · {formatDate(r.created_at)}
                          </span>
                        </p>
                      </div>
                      {r.status === "hidden" ? (
                        <Badge variant="warning">Hidden</Badge>
                      ) : (
                        <Badge variant="success">Showing</Badge>
                      )}
                    </div>
                    <p className="whitespace-pre-line text-sm text-ink">{r.body}</p>
                    {r.host_response && (
                      <p className="rounded-md bg-surface-muted px-3 py-2 text-sm text-ink-muted">
                        <span className="font-medium text-ink">Host&apos;s reply: </span>
                        {r.host_response}
                      </p>
                    )}
                    {r.status === "hidden" && r.moderation_reason && (
                      <p className="text-sm text-ink-muted">
                        <span className="font-medium text-ink">Why it&apos;s hidden: </span>
                        {r.moderation_reason}
                      </p>
                    )}
                    <div className="flex justify-end">
                      {r.status === "hidden" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void restore(r)}
                          isLoading={busyId === r.id}
                          disabled={busyId !== null}
                        >
                          Show again
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setReason("");
                            setHideFor(r);
                          }}
                          disabled={busyId !== null}
                        >
                          Hide
                        </Button>
                      )}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Modal
        isOpen={hideFor !== null}
        onClose={() => {
          if (!busyId) setHideFor(null);
        }}
        title="Hide this review?"
        description="It comes off the listing page and out of the rating. The guest still sees it, with your reason."
        maxWidth="md"
      >
        <div className="space-y-4">
          <Textarea
            label="Reason (the guest sees this)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="For example: it includes the host's phone number."
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setHideFor(null)} disabled={busyId !== null}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void hide()} isLoading={busyId !== null}>
              Hide review
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
