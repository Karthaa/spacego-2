// Unit tests for the admin Users page rules (src/lib/admin/roles.ts). The
// database enforces the same rules in spacego_admin_set_role.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACCOUNT_ROLES, ROLE_LABELS, isAccountRole, matchesAccount, roleChangeProblem } from "../../src/lib/admin/roles.ts";

const admin = { id: "a1", role: "admin" };

test("the three roles have people-facing names", () => {
  assert.deepEqual([...ACCOUNT_ROLES], ["seeker", "owner", "admin"]);
  assert.deepEqual(ACCOUNT_ROLES.map((r) => ROLE_LABELS[r]), ["Guest", "Host", "Admin"]);
  assert.equal(isAccountRole("owner"), true);
  assert.equal(isAccountRole("superuser"), false);
  assert.equal(isAccountRole(undefined), false);
});

test("an admin can change someone else's role", () => {
  assert.equal(roleChangeProblem(admin, { id: "u2", role: "seeker" }, "owner"), null);
  assert.equal(roleChangeProblem(admin, { id: "u2", role: "owner" }, "admin"), null);
  assert.equal(roleChangeProblem(admin, { id: "u3", role: "admin" }, "seeker"), null);
});

test("nobody but an admin can change roles", () => {
  assert.match(roleChangeProblem(null, { id: "u2", role: "seeker" }, "owner"), /Only SpaceGo admins/);
  assert.match(roleChangeProblem({ id: "h1", role: "owner" }, { id: "u2", role: "seeker" }, "admin"), /Only SpaceGo admins/);
});

test("an admin can't change their own role, so the last admin can't lock everyone out", () => {
  assert.match(roleChangeProblem(admin, { id: "a1", role: "admin" }, "seeker"), /your own role/);
});

test("unknown or unchanged roles are refused", () => {
  assert.match(roleChangeProblem(admin, { id: "u2", role: "seeker" }, "root"), /guest, host or admin/);
  assert.match(roleChangeProblem(admin, { id: "u2", role: "owner" }, "owner"), /already has/);
});

test("search matches name or email, ignoring case and spaces", () => {
  const a = { email: "Asha@Example.com", full_name: "Asha Menon" };
  assert.equal(matchesAccount(a, ""), true);
  assert.equal(matchesAccount(a, "  menon "), true);
  assert.equal(matchesAccount(a, "example.COM"), true);
  assert.equal(matchesAccount(a, "ravi"), false);
});
