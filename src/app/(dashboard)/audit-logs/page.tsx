import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { ScrollText } from "lucide-react";
import AuditLogList from "./AuditLogList";

export default async function AuditLogsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.AUDIT_VIEW)) redirect("/dashboard");

  const systems = await prisma.system.findMany({
    where: { deletedAt: null },
    select: { id: true, systemName: true, systemCode: true },
    orderBy: { systemName: "asc" },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-purple-500/10 rounded-lg">
          <ScrollText className="w-5 h-5 text-purple-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Audit Log</h2>
          <p className="text-xs text-gray-500">ประวัติการดำเนินการทั้งหมดในระบบ</p>
        </div>
      </div>

      <AuditLogList systems={systems} />
    </div>
  );
}
