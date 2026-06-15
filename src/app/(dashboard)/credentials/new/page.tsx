import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import CredentialForm from "@/components/credentials/CredentialForm";

export default async function NewCredentialPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_CREATE)) redirect("/credentials");

  const systems = await prisma.system.findMany({
    where: { deletedAt: null },
    select: { id: true, systemName: true, systemCode: true },
    orderBy: { systemName: "asc" },
  });

  return (
    <div className="max-w-3xl space-y-5">
      <nav className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/credentials" className="hover:text-gray-300 transition-colors">Credential Vault</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-300">เพิ่ม Credential</span>
      </nav>

      <h2 className="text-lg font-bold text-white">เพิ่ม Credential</h2>

      <CredentialForm systems={systems} mode="create" />
    </div>
  );
}
