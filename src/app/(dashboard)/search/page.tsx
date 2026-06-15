import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import Link from "next/link";
import { Search, Server, Globe, KeyRound } from "lucide-react";
import EnvironmentBadge from "@/components/environments/EnvironmentBadge";
import StatusBadge from "@/components/systems/StatusBadge";
import CredentialTypeBadge from "@/components/credentials/CredentialTypeBadge";

export const metadata = { title: "ค้นหา — IT Asset Vault" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  const { q } = await searchParams;
  const query = q?.trim() || "";

  const canViewSys  = hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_VIEW);
  const canViewCred = hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_VIEW);

  let systems: {
    id: string; systemName: string; systemCode: string;
    businessOwner: string | null; techOwner: string | null; status: string;
  }[] = [];

  let components: {
    id: string; componentName: string; domain: string | null;
    publicIp: string | null; serverName: string | null;
    environment: { id: string; environmentName: string };
    system: { id: string; systemName: string; systemCode: string };
  }[] = [];

  let credentials: {
    id: string; credentialType: string; credentialName: string;
    username: string; owner: string; status: string;
    system: { id: string; systemName: string };
    environment: { id: string; environmentName: string };
  }[] = [];

  if (query.length >= 2) {
    const [sysResults, componentResults, credResults] = await Promise.all([
      canViewSys
        ? prisma.system.findMany({
            where: {
              deletedAt: null,
              OR: [
                { systemName:     { contains: query, mode: "insensitive" } },
                { systemCode:     { contains: query, mode: "insensitive" } },
                { businessOwner:  { contains: query, mode: "insensitive" } },
                { techOwner:      { contains: query, mode: "insensitive" } },
                { description:    { contains: query, mode: "insensitive" } },
                { supportTeam:    { contains: query, mode: "insensitive" } },
              ],
            },
            select: {
              id: true, systemName: true, systemCode: true,
              businessOwner: true, techOwner: true, status: true,
            },
            take: 10,
            orderBy: { systemName: "asc" },
          })
        : [],
      canViewSys
        ? prisma.component.findMany({
            where: {
              deletedAt: null,
              environment: { deletedAt: null },
              OR: [
                { componentName: { contains: query, mode: "insensitive" } },
                { domain:      { contains: query, mode: "insensitive" } },
                { publicIp:    { contains: query, mode: "insensitive" } },
                { localIp:     { contains: query, mode: "insensitive" } },
                { serverName:  { contains: query, mode: "insensitive" } },
                { url:         { contains: query, mode: "insensitive" } },
                { system: { systemName: { contains: query, mode: "insensitive" } } },
                { system: { systemCode: { contains: query, mode: "insensitive" } } },
              ],
            },
            select: {
              id: true, componentName: true, domain: true,
              publicIp: true, serverName: true,
              environment: { select: { id: true, environmentName: true } },
              system: { select: { id: true, systemName: true, systemCode: true } },
            },
            take: 10,
            orderBy: { updatedAt: "desc" },
          })
        : [],
      canViewCred
        ? prisma.credential.findMany({
            where: {
              deletedAt: null,
              OR: [
                { credentialName: { contains: query, mode: "insensitive" } },
                { username:       { contains: query, mode: "insensitive" } },
                { owner:          { contains: query, mode: "insensitive" } },
                { purpose:        { contains: query, mode: "insensitive" } },
              ],
            },
            select: {
              id: true, credentialType: true, credentialName: true,
              username: true, owner: true, status: true,
              system:      { select: { id: true, systemName: true } },
              environment: { select: { id: true, environmentName: true } },
            },
            take: 10,
            orderBy: { updatedAt: "desc" },
          })
        : [],
    ]);

    systems      = sysResults as typeof systems;
    components   = componentResults as typeof components;
    credentials  = credResults as typeof credentials;
  }

  const total = systems.length + components.length + credentials.length;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-500/10 rounded-lg">
          <Search className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">ค้นหาทั่วระบบ</h2>
          {query.length >= 2 ? (
            <p className="text-xs text-gray-500">
              คำค้น &ldquo;{query}&rdquo; — พบ {total} รายการ
            </p>
          ) : (
            <p className="text-xs text-gray-500">
              พิมพ์คำค้นหาใน Topbar (⌘K) เพื่อค้นหาระบบ, Environment และ Credential
            </p>
          )}
        </div>
      </div>

      {query.length >= 2 && total === 0 && (
        <div className="text-center py-20 text-gray-600">
          <Search className="w-10 h-10 mx-auto mb-3 opacity-20" />
          <p className="text-sm">ไม่พบผลลัพธ์สำหรับ &ldquo;{query}&rdquo;</p>
          <p className="text-xs text-gray-700 mt-1">ลองใช้คำค้นอื่น หรือตรวจสอบสิทธิ์การเข้าถึง</p>
        </div>
      )}

      {query.length > 0 && query.length < 2 && (
        <p className="text-sm text-amber-400/80">กรุณากรอกอย่างน้อย 2 ตัวอักษร</p>
      )}

      {/* Systems */}
      {systems.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-semibold text-gray-300">ระบบ (Systems)</h3>
            <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full">{systems.length}</span>
          </div>
          <div className="space-y-1.5">
            {systems.map((s) => (
              <Link key={s.id} href={`/systems/${s.id}`}
                className="flex items-center justify-between bg-gray-900 hover:bg-gray-800 border border-gray-800
                           hover:border-gray-700 rounded-lg px-4 py-3 transition-all group">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">
                    {s.systemCode}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-white group-hover:text-blue-300 transition-colors">
                      {s.systemName}
                    </div>
                    {(s.businessOwner || s.techOwner) && (
                      <div className="text-xs text-gray-500 mt-0.5">
                        {[s.businessOwner, s.techOwner].filter(Boolean).join(" · ")}
                      </div>
                    )}
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Environments */}
      {components.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-green-400" />
            <h3 className="text-sm font-semibold text-gray-300">Component / Endpoint</h3>
            <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full">{components.length}</span>
          </div>
          <div className="space-y-1.5">
            {components.map((component) => (
              <Link key={component.id} href={`/systems/${component.system.id}`}
                className="flex items-center justify-between bg-gray-900 hover:bg-gray-800 border border-gray-800
                           hover:border-gray-700 rounded-lg px-4 py-3 transition-all group">
                <div className="flex items-center gap-3">
                  <EnvironmentBadge type={component.environment.environmentName} />
                  <div>
                    <div className="text-sm font-medium text-white group-hover:text-green-300 transition-colors">
                      {component.componentName}
                    </div>
                    <div className="text-xs text-gray-500 font-mono mt-0.5">
                      {[component.system.systemName, component.domain, component.publicIp, component.serverName].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-gray-600 font-mono">{component.system.systemCode}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Credentials */}
      {credentials.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-gray-300">Credential</h3>
            <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full">{credentials.length}</span>
          </div>
          <div className="space-y-1.5">
            {credentials.map((c) => (
              <Link key={c.id} href={`/credentials/${c.id}/edit`}
                className="flex items-center justify-between bg-gray-900 hover:bg-gray-800 border border-gray-800
                           hover:border-gray-700 rounded-lg px-4 py-3 transition-all group">
                <div className="flex items-center gap-3">
                  <CredentialTypeBadge type={c.credentialType} />
                  <div>
                    <div className="text-sm font-medium text-white group-hover:text-amber-300 transition-colors">
                      {c.credentialName}
                    </div>
                    <div className="text-xs text-gray-500 font-mono mt-0.5">
                      {c.username} · {c.system.systemName}
                      {c.environment ? ` · ${c.environment.environmentName}` : ""}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-gray-500">{c.owner}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
