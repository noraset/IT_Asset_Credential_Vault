import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import EnvironmentForm from "@/components/environments/EnvironmentForm";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default async function NewEnvironmentPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_CREATE)) redirect("/systems");

  const { id } = await params;
  const system = await prisma.system.findFirst({ where: { id, deletedAt: null } });
  if (!system) notFound();

  return (
    <div className="space-y-5 max-w-4xl">
      <nav className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/systems" className="hover:text-gray-300 transition-colors">ระบบ</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href={`/systems/${id}`} className="hover:text-gray-300 transition-colors">{system.systemName}</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-300">เพิ่ม Environment</span>
      </nav>
      <div>
        <h2 className="text-xl font-bold text-white">เพิ่ม Environment</h2>
        <p className="text-sm text-gray-400 mt-0.5">
          ระบบ: <span className="text-blue-400 font-mono">{system.systemCode}</span> — {system.systemName}
        </p>
      </div>
      <EnvironmentForm mode="create" systemId={id} systemName={system.systemName} />
    </div>
  );
}
