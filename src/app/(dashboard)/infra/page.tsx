import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import EnvironmentBadge from "@/components/environments/EnvironmentBadge";
import StatusBadge from "@/components/systems/StatusBadge";
import Link from "next/link";
import { ExternalLink, Globe, Network, Server } from "lucide-react";
import InfraFilter from "./InfraFilter";

const SERVER_TYPE_LABEL: Record<string, string> = {
  WEB_SERVER: "Web Server", APP_SERVER: "App Server", API_SERVER: "API Server",
  DB_SERVER: "DB Server", FILE_SERVER: "File Server", REDIS: "Redis",
  QUEUE: "Queue", BATCH_JOB: "Batch Job", SFTP: "SFTP",
};

export default async function InfraPage({
  searchParams,
}: {
  searchParams: Promise<{ env?: string; search?: string; status?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_VIEW)) redirect("/dashboard");

  const { env, search, status } = await searchParams;

  const components = await prisma.component.findMany({
    where: {
      deletedAt: null,
      environment: {
        deletedAt: null,
        ...(env ? { environmentName: env as "DEV" | "SIT" | "UAT" | "PRE_PROD" | "PROD" } : {}),
      },
      ...(status ? { status: status as "ACTIVE" | "INACTIVE" | "DEPRECATED" } : {}),
      ...(search
        ? {
            OR: [
              { componentName: { contains: search, mode: "insensitive" } },
              { url:        { contains: search, mode: "insensitive" } },
              { domain:     { contains: search, mode: "insensitive" } },
              { publicIp:   { contains: search, mode: "insensitive" } },
              { localIp:    { contains: search, mode: "insensitive" } },
              { serverName: { contains: search, mode: "insensitive" } },
              { system:     { systemName: { contains: search, mode: "insensitive" } } },
              { system:     { systemCode: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      system: { select: { id: true, systemName: true, systemCode: true } },
      environment: { select: { id: true, environmentName: true } },
    },
    orderBy: [{ system: { systemName: "asc" } }, { componentName: "asc" }],
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Server / Infrastructure</h2>
        <p className="text-sm text-gray-400 mt-0.5">
          Components / Endpoints ทั้งหมด {components.length} รายการ
        </p>
      </div>

      <InfraFilter currentEnv={env} currentStatus={status} currentSearch={search} />

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400 uppercase tracking-wide">
              <th className="text-left px-4 py-3">ระบบ</th>
              <th className="text-left px-4 py-3">Env</th>
              <th className="text-left px-4 py-3">Web / API URL</th>
              <th className="text-left px-4 py-3">Domain</th>
              <th className="text-left px-4 py-3">Public IP</th>
              <th className="text-left px-4 py-3">Local IP</th>
              <th className="text-left px-4 py-3">Server</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Port</th>
              <th className="text-left px-4 py-3">สถานะ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/60">
            {components.map((component) => (
              <tr key={component.id} className="hover:bg-gray-800/30 transition-colors">
                <td className="px-4 py-3">
                  <Link href={`/systems/${component.system.id}`}
                    className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
                    {component.system.systemName}
                  </Link>
                  <div className="font-mono text-gray-600 mt-0.5">{component.system.systemCode}</div>
                </td>
                <td className="px-4 py-3"><EnvironmentBadge type={component.environment.environmentName} /></td>
                <td className="px-4 py-3 max-w-[180px]">
                  {component.url && (
                    <a href={component.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-blue-400 hover:text-blue-300 truncate">
                      <Globe className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{component.url.replace(/^https?:\/\//, "")}</span>
                      <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                    </a>
                  )}
                  <div className="text-gray-500 mt-0.5 truncate">{component.componentName}</div>
                  {!component.url && <span className="text-gray-600">—</span>}
                </td>
                <td className="px-4 py-3 font-mono text-gray-300">{component.domain || "—"}</td>
                <td className="px-4 py-3 font-mono text-gray-300">
                  {component.publicIp ? (
                    <span className="flex items-center gap-1"><Network className="w-3 h-3 text-gray-500" />{component.publicIp}</span>
                  ) : "—"}
                </td>
                <td className="px-4 py-3 font-mono text-gray-300">{component.localIp || "—"}</td>
                <td className="px-4 py-3 font-mono text-gray-300">
                  {component.serverName ? (
                    <span className="flex items-center gap-1"><Server className="w-3 h-3 text-gray-500" />{component.serverName}</span>
                  ) : "—"}
                </td>
                <td className="px-4 py-3 text-gray-400">
                  {component.serverType ? SERVER_TYPE_LABEL[component.serverType] ?? component.serverType : component.componentType}
                </td>
                <td className="px-4 py-3 font-mono text-gray-300">{component.port || "—"}</td>
                <td className="px-4 py-3"><StatusBadge status={component.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {components.length === 0 && (
          <div className="text-center py-14 text-gray-600">
            <Server className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">ไม่พบ Environment ที่ตรงกับเงื่อนไข</p>
          </div>
        )}
      </div>
    </div>
  );
}
