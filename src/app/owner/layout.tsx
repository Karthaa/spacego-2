import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/server";
import { OwnerShell } from "@/components/layout/OwnerShell";

export const metadata: Metadata = {
  title: "Host dashboard",
  robots: { index: false, follow: false },
};

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Admins may use the host pages too, to add and manage SpaceGo's own spaces.
  const profile = await requireRole(["owner", "admin"], "/owner");

  return <OwnerShell profile={profile}>{children}</OwnerShell>;
}
