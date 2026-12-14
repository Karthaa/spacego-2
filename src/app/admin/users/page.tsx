"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { SpaceGoStore } from "@/lib/data/store";
import { AdminAccount, UserRole } from "@/types";
import { ACCOUNT_ROLES, ROLE_HELP, ROLE_LABELS, matchesAccount, roleChangeProblem } from "@/lib/admin/roles";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { FilterTabs, PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { formatDate } from "@/lib/utils";
import { Users } from "lucide-react";

const GRID_COLS = "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_12rem]";

type RoleFilter = "all" | UserRole;

export default function AdminUsersPage() {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [accounts, setAccounts] = useState<AdminAccount[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RoleFilter>("all");
  const [pending, setPending] = useState<{ account: AdminAccount; role: UserRole } | null>(null);
  const [busy, setBusy] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);
  const load = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    SpaceGoStore.listAccounts().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setAccounts(result.data);
        setLoadError(null);
      } else {
        setAccounts([]);
        setLoadError(result.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const list = useMemo(() => accounts ?? [], [accounts]);
  const visible = list.filter((a) => (filter === "all" || a.role === filter) && matchesAccount(a, query));
  const filterOptions = (["all", ...ACCOUNT_ROLES] as const).map((value) => ({
    value,
    label: value === "all" ? "All" : `${ROLE_LABELS[value]}s`,
    count: value === "all" ? list.length : list.filter((a) => a.role === value).length,
  }));

  const confirmChange = async () => {
    if (!pending || busy) return;
    setBusy(true);
    const result = await SpaceGoStore.setAccountRole(pending.account, pending.role);
    setBusy(false);
    if (!result.ok) {
      error("Could not change the role", result.error);
      return;
    }
    const name = pending.account.full_name || pending.account.email;
    success("Role changed", `${name} is now ${ROLE_LABELS[pending.role].toLowerCase()}. They see it next time they sign in.`);
    setAccounts((current) =>
      (current ?? []).map((a) => (a.id === pending.account.id ? { ...a, role: pending.role } : a))
    );
    setPending(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Every SpaceGo account and its role. Make someone a host so they can list spaces, or an admin so they can help run SpaceGo."
      />

      {accounts === null ? (
        <Card className="h-40 skeleton-shimmer" aria-hidden="true">
          <span className="sr-only">Loading accounts</span>
        </Card>
      ) : loadError ? (
        <EmptyState
          icon={<Users />}
          title="Accounts couldn't be loaded"
          description={loadError}
          actionLabel="Try again"
          onAction={load}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <FilterTabs label="Filter accounts by role" value={filter} options={filterOptions} onChange={setFilter} />
            <div className="md:w-72">
              <Input
                type="search"
                aria-label="Search by name or email"
                placeholder="Search by name or email"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={<Users />}
              title="No accounts match"
              description="Try another name, email or role."
              actionLabel="Show everyone"
              onAction={() => {
                setQuery("");
                setFilter("all");
              }}
            />
          ) : (
            <Card padding="none" role="table" aria-label="Accounts">
              <div
                role="row"
                className={`hidden border-b border-line bg-surface-muted px-6 py-2.5 text-sm font-medium text-ink-muted md:grid md:gap-4 ${GRID_COLS}`}
              >
                <span role="columnheader">Account</span>
                <span role="columnheader">Role</span>
                <span role="columnheader">Joined</span>
                <span role="columnheader">Change role</span>
              </div>
              <div role="rowgroup" className="divide-y divide-line">
                {visible.map((a) => {
                  const isYou = user?.id === a.id;
                  return (
                    <div
                      key={a.id}
                      role="row"
                      className={`grid grid-cols-1 gap-3 px-5 py-4 sm:px-6 md:items-center md:gap-4 ${GRID_COLS}`}
                    >
                      <div role="cell" className="min-w-0">
                        <p className="truncate text-base font-medium text-ink">
                          {a.full_name || "No name"}
                          {isYou && <span className="ml-2 text-sm font-normal text-ink-muted">(you)</span>}
                        </p>
                        <p className="truncate text-sm text-ink-subtle">{a.email}</p>
                      </div>
                      <div role="cell">
                        <Badge variant={a.role === "admin" ? "brand" : a.role === "owner" ? "success" : "neutral"}>
                          {ROLE_LABELS[a.role]}
                        </Badge>
                      </div>
                      <div role="cell" className="text-sm text-ink-muted">
                        {a.created_at ? formatDate(a.created_at) : "Unknown"}
                      </div>
                      <div role="cell">
                        <Select
                          aria-label={`Change role for ${a.full_name || a.email}`}
                          value={a.role}
                          disabled={busy || isYou}
                          title={isYou ? "You can't change your own role. Ask another admin." : undefined}
                          onChange={(e) => {
                            const role = e.target.value as UserRole;
                            const problem = roleChangeProblem(user, a, role);
                            if (problem) {
                              error("Could not change the role", problem);
                              return;
                            }
                            setPending({ account: a, role });
                          }}
                        >
                          {ACCOUNT_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </>
      )}

      <Modal
        isOpen={pending !== null}
        onClose={() => {
          if (!busy) setPending(null);
        }}
        title="Change this account's role?"
        description={
          pending
            ? `${pending.account.full_name || pending.account.email} will change from ${ROLE_LABELS[pending.account.role].toLowerCase()} to ${ROLE_LABELS[pending.role].toLowerCase()}.`
            : undefined
        }
        maxWidth="md"
      >
        {pending && (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">{ROLE_HELP[pending.role]}</p>
            {pending.role === "admin" && (
              <p className="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">
                Admins can see every account, booking and listing. Only make people you trust an admin.
              </p>
            )}
            <p className="text-sm text-ink-muted">
              They get a notification, and the change shows the next time they sign in.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setPending(null)} disabled={busy}>
                Cancel
              </Button>
              <Button onClick={() => void confirmChange()} isLoading={busy}>
                Make {ROLE_LABELS[pending.role].toLowerCase()}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
