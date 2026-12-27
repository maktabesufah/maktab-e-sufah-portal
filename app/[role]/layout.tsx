import { notFound } from "next/navigation";
import PortalShell from "@/components/PortalShell";
import { requireRole } from "@/lib/firebase/admin";
import { nav, type Role } from "@/lib/nav";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!(role in nav)) notFound();
  await requireRole(role);
  return <PortalShell role={role as Role}>{children}</PortalShell>;
}
