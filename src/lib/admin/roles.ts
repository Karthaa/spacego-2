/**
 * Account roles as the admin Users page shows them. The database stores
 * seeker, owner and admin; people know them as guest, host and admin.
 * No imports, so the unit tests can load this file with node directly.
 */

export type AccountRole = "seeker" | "owner" | "admin";

export const ACCOUNT_ROLES: readonly AccountRole[] = ["seeker", "owner", "admin"];

export const ROLE_LABELS: Record<AccountRole, string> = {
  seeker: "Guest",
  owner: "Host",
  admin: "Admin",
};

export const ROLE_HELP: Record<AccountRole, string> = {
  seeker: "Finds and books spaces.",
  owner: "Lists spaces and answers booking requests.",
  admin: "Reviews listings, manages accounts and hides reviews. Can also add spaces.",
};

export function isAccountRole(value: unknown): value is AccountRole {
  return typeof value === "string" && (ACCOUNT_ROLES as readonly string[]).includes(value);
}

/**
 * Why a role can't be changed, or null when it can. Mirrors the rules in
 * spacego_admin_set_role so the page explains a refusal before calling it.
 */
export function roleChangeProblem(
  viewer: { id: string; role: string } | null | undefined,
  target: { id: string; role: string },
  next: string
): string | null {
  if (!viewer || viewer.role !== "admin") return "Only SpaceGo admins can change roles.";
  if (!isAccountRole(next)) return "Choose guest, host or admin.";
  if (viewer.id === target.id) return "You can't change your own role. Ask another admin.";
  if (target.role === next) return "This account already has that role.";
  return null;
}

/** Case-insensitive match on name or email, for the search box. */
export function matchesAccount(account: { email: string; full_name: string }, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return account.email.toLowerCase().includes(q) || account.full_name.toLowerCase().includes(q);
}
