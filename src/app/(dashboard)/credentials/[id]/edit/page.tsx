import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import CredentialForm from "@/components/credentials/CredentialForm";

export default async function EditCredentialPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_EDIT)) redirect("/credentials");

  const { id } = await params;

  const [credential, systems] = await Promise.all([
    prisma.credential.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true, credentialType: true, credentialName: true,
        username: true, role: true, purpose: true, owner: true,
        expireDate: true, status: true, remark: true,
        systemId: true, environmentId: true, componentId: true,
      },
    }),
    prisma.system.findMany({
      where: { deletedAt: null },
      select: { id: true, systemName: true, systemCode: true },
      orderBy: { systemName: "asc" },
    }),
  ]);

  if (!credential) notFound();

  const initialData = {
    systemId:       credential.systemId,
    environmentId:  credential.environmentId,
    componentId:    credential.componentId ?? "",
    credentialType: credential.credentialType,
    credentialName: credential.credentialName,
    username:       credential.username,
    password:       "",
    role:           credential.role ?? "",
    purpose:        credential.purpose ?? "",
    owner:          credential.owner,
    expireDate:     credential.expireDate
      ? credential.expireDate.toISOString().split("T")[0]
      : "",
    status:         credential.status,
    remark:         credential.remark ?? "",
  };

  return (
    <div className="max-w-3xl space-y-5">
      <nav className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/credentials" className="hover:text-gray-300 transition-colors">Credential Vault</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-300">แก้ไข Credential</span>
      </nav>

      <h2 className="text-lg font-bold text-white">แก้ไข: {credential.credentialName}</h2>

      <CredentialForm
        systems={systems}
        credentialId={id}
        initialData={initialData}
        mode="edit"
      />
    </div>
  );
}
