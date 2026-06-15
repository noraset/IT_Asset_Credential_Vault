import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import StatusBadge from "@/components/systems/StatusBadge";
import EnvironmentBadge from "@/components/environments/EnvironmentBadge";
import EnvActions from "./EnvActions";
import SystemCredentials from "@/components/credentials/SystemCredentials";
import SystemDeleteButton from "@/components/systems/SystemDeleteButton";
import Link from "next/link";
import {
  ChevronRight, ExternalLink, Pencil, Server, KeyRound,
  Globe, Cpu, Database, Network,
} from "lucide-react";

const SERVER_TYPE_LABEL: Record<string, string> = {
  WEB_SERVER: "Web Server", APP_SERVER: "App Server", API_SERVER: "API Server",
  DB_SERVER: "DB Server", FILE_SERVER: "File Server", REDIS: "Redis",
  QUEUE: "Queue", BATCH_JOB: "Batch Job", SFTP: "SFTP",
};

function InfoRow({ label, value, link }: { label: string; value?: string | null; link?: boolean }) {
  if (!value) return (
    <div>
      <dt className="text-xs text-gray-500 mb-0.5">{label}</dt>
      <dd className="text-sm text-gray-600">—</dd>
    </div>
  );
  return (
    <div>
      <dt className="text-xs text-gray-500 mb-0.5">{label}</dt>
      <dd className="text-sm text-white break-all">
        {link ? (
          <a href={value} target="_blank" rel="noopener noreferrer"
            className="text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors">
            <span className="truncate max-w-[180px]">{value.replace(/^https?:\/\//, "")}</span>
            <ExternalLink className="w-3 h-3 flex-shrink-0" />
          </a>
        ) : value}
      </dd>
    </div>
  );
}

export default async function SystemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_VIEW)) redirect("/dashboard");

  const { id } = await params;
  const system = await prisma.system.findFirst({
    where: { id, deletedAt: null },
    include: {
      environments: { where: { deletedAt: null }, orderBy: { environmentName: "asc" } },
      _count: { select: { credentials: true } },
    },
  });
  if (!system) notFound();

  const perms             = session.user.permissions;
  const canEditSystem     = hasPermission(perms, PERMISSIONS.SYSTEM_EDIT);
  const canDeleteSystem   = hasPermission(perms, PERMISSIONS.SYSTEM_DELETE);
  const canAddEnv         = hasPermission(perms, PERMISSIONS.ENVIRONMENT_CREATE);
  const canEditEnv        = hasPermission(perms, PERMISSIONS.ENVIRONMENT_EDIT);
  const canDisableEnv     = hasPermission(perms, PERMISSIONS.ENVIRONMENT_DISABLE);
  const canViewCred       = hasPermission(perms, PERMISSIONS.CREDENTIAL_VIEW);
  const canCreateCred     = hasPermission(perms, PERMISSIONS.CREDENTIAL_CREATE);
  const canEditCred       = hasPermission(perms, PERMISSIONS.CREDENTIAL_EDIT);
  const canRevealCred     = hasPermission(perms, PERMISSIONS.CREDENTIAL_REVEAL);
  const canRevealProdCred = hasPermission(perms, PERMISSIONS.CREDENTIAL_REVEAL_PROD);
  const canCopyCred       = hasPermission(perms, PERMISSIONS.CREDENTIAL_COPY);

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/systems" className="hover:text-gray-300 transition-colors">ระบบ</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-300">{system.systemName}</span>
      </nav>

      {/* Title bar */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-xl font-bold text-white">{system.systemName}</h2>
            <StatusBadge status={system.status} />
          </div>
          <p className="text-sm font-mono text-blue-400 mt-1">{system.systemCode}</p>
          {system.description && <p className="text-sm text-gray-400 mt-1 max-w-xl">{system.description}</p>}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {canEditSystem && (
            <Link href={`/systems/${id}/edit`}
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg transition-colors">
              <Pencil className="w-3.5 h-3.5" /> แก้ไข
            </Link>
          )}
          {canDeleteSystem && (
            <SystemDeleteButton systemId={id} systemName={system.systemName} />
          )}
        </div>
      </div>

      {/* Stats mini */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-lg px-4 py-2.5">
          <Server className="w-4 h-4 text-purple-400" />
          <span className="text-sm text-gray-300">{system.environments.length} Environments</span>
        </div>
        <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-lg px-4 py-2.5">
          <KeyRound className="w-4 h-4 text-green-400" />
          <span className="text-sm text-gray-300">{system._count.credentials} Credentials</span>
        </div>
      </div>

      {/* Detail cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">เจ้าของระบบ</h3>
          <dl className="grid grid-cols-2 gap-4">
            <InfoRow label="Business Owner" value={system.businessOwner} />
            <InfoRow label="Tech Owner" value={system.techOwner} />
            <InfoRow label="Support Team" value={system.supportTeam} />
          </dl>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Links</h3>
          <dl className="space-y-3">
            <InfoRow label="Repository" value={system.repositoryLink} link />
            <InfoRow label="ClickUp" value={system.clickupLink} link />
            <InfoRow label="Document" value={system.documentLink} link />
          </dl>
        </div>
      </div>

      {system.remark && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">หมายเหตุ</h3>
          <p className="text-sm text-gray-300">{system.remark}</p>
        </div>
      )}

      {/* ─── Environments ─────────────────────────────────────────────────── */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white">
            Environments
            <span className="ml-2 text-xs text-gray-500 font-normal">({system.environments.length})</span>
          </h3>
          {canAddEnv && (
            <Link href={`/systems/${id}/environments/new`}
              className="flex items-center gap-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-colors">
              + เพิ่ม Environment
            </Link>
          )}
        </div>

        {system.environments.length === 0 ? (
          <div className="text-center py-10 text-gray-600">
            <Server className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">ยังไม่มี Environment</p>
            {canAddEnv && (
              <Link href={`/systems/${id}/environments/new`}
                className="text-xs text-blue-400 hover:text-blue-300 mt-2 inline-block">
                + เพิ่ม Environment แรก
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {system.environments.map((env) => (
              <div key={env.id} className="border border-gray-800 hover:border-gray-700 rounded-xl p-4 transition-colors">
                {/* Env header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <EnvironmentBadge type={env.environmentName} />
                    <StatusBadge status={env.status} />
                    {env.serverType && (
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Cpu className="w-3 h-3" />{SERVER_TYPE_LABEL[env.serverType] ?? env.serverType}
                      </span>
                    )}
                  </div>
                  <EnvActions
                    envId={env.id}
                    systemId={id}
                    canEdit={canEditEnv}
                    canDisable={canDisableEnv}
                    isActive={env.status === "ACTIVE"}
                  />
                </div>

                {/* URLs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                  {[
                    { icon: Globe, label: "Web", val: env.webUrl },
                    { icon: Cpu,   label: "API", val: env.apiUrl },
                    { icon: Globe, label: "Admin", val: env.adminUrl },
                    { icon: Globe, label: "Health", val: env.healthCheckUrl },
                  ].map(({ icon: Icon, label, val }) => val ? (
                    <div key={label} className="min-w-0">
                      <div className="text-xs text-gray-500 mb-0.5 flex items-center gap-1">
                        <Icon className="w-3 h-3" />{label}
                      </div>
                      <a href={val} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors">
                        <span className="truncate">{val.replace(/^https?:\/\//, "")}</span>
                        <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                      </a>
                    </div>
                  ) : null)}
                </div>

                {/* Network + Server grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {[
                    { icon: Network, label: "Domain",   val: env.domain },
                    { icon: Network, label: "Public IP", val: env.publicIp },
                    { icon: Network, label: "Local IP",  val: env.localIp },
                    { icon: Server,  label: "Server",    val: env.serverName },
                    { icon: Database,label: "Port",      val: env.port },
                    { icon: Database,label: "Database",  val: env.databaseName },
                    { icon: Server,  label: "SFTP Path", val: env.sftpPath },
                  ].map(({ icon: Icon, label, val }) => val ? (
                    <div key={label}>
                      <div className="text-xs text-gray-500 mb-0.5 flex items-center gap-1">
                        <Icon className="w-3 h-3" />{label}
                      </div>
                      <div className="text-xs text-gray-300 font-mono">{val}</div>
                    </div>
                  ) : null)}
                </div>

                {env.remark && (
                  <p className="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-800">{env.remark}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Credentials */}
      {canViewCred && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-green-400" />
              Credential Vault
              <span className="text-xs text-gray-500 font-normal">({system._count.credentials})</span>
            </h3>
            {canCreateCred && (
              <Link href="/credentials/new"
                className="flex items-center gap-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-colors">
                + เพิ่ม Credential
              </Link>
            )}
          </div>
          <SystemCredentials
            systemId={id}
            canCreate={canCreateCred}
            canEdit={canEditCred}
            canReveal={canRevealCred}
            canRevealProd={canRevealProdCred}
            canCopy={canCopyCred}
          />
        </div>
      )}

      {/* Meta */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">ข้อมูลระบบ</h3>
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <InfoRow label="สร้างโดย" value={system.createdBy} />
          <InfoRow label="วันที่สร้าง" value={system.createdAt.toLocaleDateString("th-TH")} />
          <InfoRow label="อัปเดตโดย" value={system.updatedBy ?? undefined} />
          <InfoRow label="อัปเดตล่าสุด" value={system.updatedAt.toLocaleDateString("th-TH")} />
        </dl>
      </div>
    </div>
  );
}
