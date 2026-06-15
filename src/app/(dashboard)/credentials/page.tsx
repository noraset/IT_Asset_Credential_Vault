import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { KeyRound } from "lucide-react";
import CredentialVault from "./CredentialVault";

export default async function CredentialsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_VIEW)) redirect("/dashboard");

  const perms = session.user.permissions;

  const systems = await prisma.system.findMany({
    where: { deletedAt: null },
    select: { id: true, systemName: true, systemCode: true },
    orderBy: { systemName: "asc" },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-green-500/10 rounded-lg">
          <KeyRound className="w-5 h-5 text-green-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Credential Vault</h2>
          <p className="text-xs text-gray-500">รหัสผ่านและ Credentials ทั้งหมด — เข้ารหัส AES-256</p>
        </div>
      </div>

      <CredentialVault
        systems={systems}
        canCreate={hasPermission(perms, PERMISSIONS.CREDENTIAL_CREATE)}
        canEdit={hasPermission(perms, PERMISSIONS.CREDENTIAL_EDIT)}
        canDisable={hasPermission(perms, PERMISSIONS.CREDENTIAL_DISABLE)}
        canReveal={hasPermission(perms, PERMISSIONS.CREDENTIAL_REVEAL)}
        canRevealProd={hasPermission(perms, PERMISSIONS.CREDENTIAL_REVEAL_PROD)}
        canCopy={hasPermission(perms, PERMISSIONS.CREDENTIAL_COPY)}
        canExport={hasPermission(perms, PERMISSIONS.EXPORT_CREDENTIAL)}
      />
    </div>
  );
}
