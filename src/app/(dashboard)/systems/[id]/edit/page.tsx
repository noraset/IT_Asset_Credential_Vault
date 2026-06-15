import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import SystemForm from "@/components/systems/SystemForm";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default async function EditSystemPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_EDIT)) redirect("/systems");

  const { id } = await params;
  const system = await prisma.system.findFirst({ where: { id, deletedAt: null } });
  if (!system) notFound();

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/systems" className="hover:text-gray-300 transition-colors">ระบบ</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href={`/systems/${id}`} className="hover:text-gray-300 transition-colors">{system.systemName}</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-300">แก้ไข</span>
      </nav>

      <div>
        <h2 className="text-xl font-bold text-white">แก้ไขระบบ</h2>
        <p className="text-sm font-mono text-blue-400 mt-0.5">{system.systemCode}</p>
      </div>

      <SystemForm
        mode="edit"
        systemId={id}
        initialData={{
          systemName: system.systemName,
          systemCode: system.systemCode,
          description: system.description ?? "",
          businessOwner: system.businessOwner ?? "",
          techOwner: system.techOwner ?? "",
          supportTeam: system.supportTeam ?? "",
          repositoryLink: system.repositoryLink ?? "",
          clickupLink: system.clickupLink ?? "",
          documentLink: system.documentLink ?? "",
          status: system.status,
          remark: system.remark ?? "",
        }}
      />
    </div>
  );
}
