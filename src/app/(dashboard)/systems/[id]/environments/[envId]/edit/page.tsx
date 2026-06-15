import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import EnvironmentForm from "@/components/environments/EnvironmentForm";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

const ENV_LABELS: Record<string, string> = {
  DEV: "DEV", SIT: "SIT", UAT: "UAT", PRE_PROD: "Pre-Prod", PROD: "PROD",
};

export default async function EditEnvironmentPage({
  params,
}: {
  params: Promise<{ id: string; envId: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_EDIT)) redirect("/systems");

  const { id, envId } = await params;
  const [system, env] = await Promise.all([
    prisma.system.findFirst({ where: { id, deletedAt: null } }),
    prisma.environment.findFirst({ where: { id: envId, systemId: id, deletedAt: null } }),
  ]);
  if (!system || !env) notFound();

  return (
    <div className="space-y-5 max-w-4xl">
      <nav className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/systems" className="hover:text-gray-300 transition-colors">ระบบ</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href={`/systems/${id}`} className="hover:text-gray-300 transition-colors">{system.systemName}</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-300">แก้ไข {ENV_LABELS[env.environmentName] ?? env.environmentName}</span>
      </nav>
      <div>
        <h2 className="text-xl font-bold text-white">
          แก้ไข Environment — {ENV_LABELS[env.environmentName] ?? env.environmentName}
        </h2>
        <p className="text-sm text-gray-400 mt-0.5">
          ระบบ: <span className="text-blue-400 font-mono">{system.systemCode}</span> — {system.systemName}
        </p>
      </div>
      <EnvironmentForm
        mode="edit"
        systemId={id}
        systemName={system.systemName}
        envId={envId}
        initialData={{
          environmentName: env.environmentName,
          webUrl: env.webUrl ?? "",
          apiUrl: env.apiUrl ?? "",
          adminUrl: env.adminUrl ?? "",
          healthCheckUrl: env.healthCheckUrl ?? "",
          domain: env.domain ?? "",
          publicIp: env.publicIp ?? "",
          localIp: env.localIp ?? "",
          serverName: env.serverName ?? "",
          serverType: env.serverType ?? "",
          port: env.port ?? "",
          databaseName: env.databaseName ?? "",
          sftpPath: env.sftpPath ?? "",
          status: env.status,
          remark: env.remark ?? "",
        }}
      />
    </div>
  );
}
