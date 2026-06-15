import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import {
  LayoutDashboard, Server, KeyRound, AlertTriangle,
  Clock, Eye, RefreshCw, User, TrendingUp,
} from "lucide-react";
import Link from "next/link";
import EnvironmentBadge from "@/components/environments/EnvironmentBadge";
import StatusBadge from "@/components/systems/StatusBadge";

// ─── Data fetchers ────────────────────────────────────────────────────────────

async function getStats() {
  const now   = new Date();
  const in30  = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const in90  = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  const ago90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

  const [systemCount, envCount, credentialCount, expiringSoon, needsReview] = await Promise.all([
    prisma.system.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.environment.count({ where: { deletedAt: null } }),
    prisma.credential.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.credential.count({
      where: { deletedAt: null, status: "ACTIVE", expireDate: { lte: in30, gte: now } },
    }),
    prisma.credential.count({
      where: {
        deletedAt: null, status: "ACTIVE",
        OR: [
          { expireDate: { lte: in90, gte: now } },
          { expireDate: null, updatedAt: { lte: ago90 } },
        ],
      },
    }),
  ]);
  return { systemCount, envCount, credentialCount, expiringSoon, needsReview };
}

async function getSystemStatusBreakdown() {
  const rows = await prisma.system.groupBy({
    by: ["status"],
    where: { deletedAt: null },
    _count: { status: true },
  });
  const map: Record<string, number> = {};
  for (const r of rows) map[r.status] = r._count.status;
  return {
    ACTIVE:     map["ACTIVE"]     ?? 0,
    INACTIVE:   map["INACTIVE"]   ?? 0,
    DEPRECATED: map["DEPRECATED"] ?? 0,
  };
}

async function getTopOwners() {
  const rows = await prisma.system.groupBy({
    by: ["techOwner"],
    where: { deletedAt: null, techOwner: { not: null } },
    _count: { techOwner: true },
    orderBy: { _count: { techOwner: "desc" } },
    take: 6,
  });
  return rows
    .filter((r) => r.techOwner)
    .map((r) => ({ owner: r.techOwner as string, count: r._count.techOwner }));
}

async function getMyResponsibleSystems(userName: string) {
  return prisma.system.findMany({
    where: {
      deletedAt: null,
      OR: [
        { businessOwner: { contains: userName, mode: "insensitive" } },
        { techOwner:     { contains: userName, mode: "insensitive" } },
        { supportTeam:   { contains: userName, mode: "insensitive" } },
      ],
    },
    select: {
      id: true, systemName: true, systemCode: true, status: true,
      businessOwner: true, techOwner: true,
      _count: { select: { credentials: true, environments: true } },
    },
    orderBy: { systemName: "asc" },
    take: 10,
  });
}

async function getRecentSystems() {
  return prisma.system.findMany({
    where: { deletedAt: null },
    orderBy: { updatedAt: "desc" },
    take: 5,
    select: { id: true, systemName: true, systemCode: true, status: true, updatedAt: true },
  });
}

async function getRecentReveals() {
  return prisma.auditLog.findMany({
    where: { action: "REVEAL_PASSWORD" },
    orderBy: { createdAt: "desc" },
    take: 8,
    select: { id: true, username: true, createdAt: true, ipAddress: true, afterData: true },
  });
}

async function getExpiringCredentials() {
  const in30 = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return prisma.credential.findMany({
    where: { deletedAt: null, status: "ACTIVE", expireDate: { lte: in30, gte: new Date() } },
    orderBy: { expireDate: "asc" },
    take: 10,
    select: {
      id: true, credentialName: true, owner: true, expireDate: true,
      system:      { select: { systemName: true } },
      environment: { select: { environmentName: true } },
    },
  });
}

async function getRecentCredentials() {
  return prisma.credential.findMany({
    where: { deletedAt: null },
    orderBy: { updatedAt: "desc" },
    take: 5,
    select: {
      id: true, credentialName: true, status: true, updatedAt: true,
      system:      { select: { systemName: true } },
      environment: { select: { environmentName: true } },
    },
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function statusColor(status: string) {
  if (status === "ACTIVE") return "text-green-400";
  if (status === "INACTIVE") return "text-gray-500";
  return "text-amber-400";
}

function daysUntil(date: Date | null): number | null {
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const session      = await auth();
  const userName     = session?.user.name ?? "";
  const perms        = session?.user.permissions ?? [];
  const canViewCred  = hasPermission(perms, PERMISSIONS.CREDENTIAL_VIEW);
  const canViewAudit = hasPermission(perms, PERMISSIONS.AUDIT_VIEW);
  const canViewSys   = hasPermission(perms, PERMISSIONS.SYSTEM_VIEW);

  const [
    stats, statusBreakdown, topOwners, mySystems,
    recentSystems, recentReveals, expiringCreds, recentCreds,
  ] = await Promise.all([
    getStats(),
    getSystemStatusBreakdown(),
    getTopOwners(),
    canViewSys  ? getMyResponsibleSystems(userName) : Promise.resolve([]),
    getRecentSystems(),
    canViewAudit ? getRecentReveals()        : Promise.resolve([]),
    canViewCred  ? getExpiringCredentials()  : Promise.resolve([]),
    canViewCred  ? getRecentCredentials()    : Promise.resolve([]),
  ]);

  const totalSystems = statusBreakdown.ACTIVE + statusBreakdown.INACTIVE + statusBreakdown.DEPRECATED;
  const maxOwnerCount = topOwners[0]?.count ?? 1;

  const statCards = [
    { label: "ระบบ (Active)", value: stats.systemCount,     icon: LayoutDashboard, color: "text-blue-400",  bg: "bg-blue-500/10" },
    { label: "Environment",    value: stats.envCount,         icon: Server,          color: "text-purple-400", bg: "bg-purple-500/10" },
    { label: "Credentials",    value: stats.credentialCount,  icon: KeyRound,        color: "text-green-400",  bg: "bg-green-500/10" },
    {
      label: "ใกล้หมดอายุ (30 วัน)",
      value: stats.expiringSoon,
      icon: AlertTriangle,
      color: stats.expiringSoon > 0 ? "text-amber-400" : "text-gray-500",
      bg:    stats.expiringSoon > 0 ? "bg-amber-500/10" : "bg-gray-800",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white">ยินดีต้อนรับ, {userName}</h2>
        <p className="text-sm text-gray-400 mt-1">ภาพรวมระบบ IT Asset &amp; Credential Vault</p>
      </div>

      {/* ── Stat cards ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-400">{c.label}</span>
                <div className={`w-9 h-9 rounded-lg ${c.bg} flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${c.color}`} />
                </div>
              </div>
              <div className={`text-3xl font-bold ${c.color}`}>{c.value}</div>
            </div>
          );
        })}
      </div>

      {/* ── Review reminder ────────────────────────────────────────── */}
      {canViewCred && stats.needsReview > 0 && (
        <div className="bg-orange-900/30 border border-orange-700/50 rounded-xl px-5 py-4 flex items-center gap-3">
          <RefreshCw className="w-5 h-5 text-orange-400 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-orange-300">มี {stats.needsReview} Credential ที่ควร Review</p>
            <p className="text-xs text-orange-500 mt-0.5">Credentials ที่ใกล้หมดอายุหรือไม่ได้อัปเดตมากกว่า 90 วัน</p>
          </div>
          <Link href="/credentials?status=ACTIVE" className="text-xs text-orange-400 hover:text-orange-300 underline whitespace-nowrap">
            ดูรายการ
          </Link>
        </div>
      )}

      {/* ── System status breakdown + Top owners ───────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Status breakdown */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-blue-400" /> ระบบตามสถานะ
          </h3>
          {totalSystems === 0 ? (
            <p className="text-sm text-gray-600">— ยังไม่มีระบบ —</p>
          ) : (
            <div className="space-y-3">
              {[
                { key: "ACTIVE",     label: "Active",     count: statusBreakdown.ACTIVE,     bar: "bg-green-500" },
                { key: "INACTIVE",   label: "Inactive",   count: statusBreakdown.INACTIVE,   bar: "bg-gray-600" },
                { key: "DEPRECATED", label: "Deprecated", count: statusBreakdown.DEPRECATED, bar: "bg-amber-500" },
              ].map(({ key, label, count, bar }) => (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs text-gray-400">{label}</span>
                    <span className="text-xs font-medium text-white">{count} ระบบ</span>
                  </div>
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${bar} rounded-full transition-all`}
                      style={{ width: totalSystems > 0 ? `${(count / totalSystems) * 100}%` : "0%" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top owners */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <User className="w-4 h-4 text-cyan-400" /> Tech Owner (top {topOwners.length})
          </h3>
          {topOwners.length === 0 ? (
            <p className="text-sm text-gray-600">— ยังไม่มีข้อมูล Owner —</p>
          ) : (
            <div className="space-y-2.5">
              {topOwners.map(({ owner, count }) => (
                <div key={owner}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-300 truncate max-w-[65%]">{owner}</span>
                    <span className="text-xs text-gray-500">{count} ระบบ</span>
                  </div>
                  <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-500/70 rounded-full"
                      style={{ width: `${(count / maxOwnerCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── My Responsible Systems ──────────────────────────────────── */}
      {canViewSys && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <User className="w-4 h-4 text-green-400" /> ระบบที่รับผิดชอบ (My Systems)
            {mySystems.length > 0 && (
              <span className="text-xs text-gray-500 font-normal">({mySystems.length} ระบบ)</span>
            )}
          </h3>
          {mySystems.length === 0 ? (
            <p className="text-sm text-gray-600">— ไม่พบระบบที่คุณเป็น Owner —</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {mySystems.map((s) => (
                <Link key={s.id} href={`/systems/${s.id}`}
                  className="border border-gray-800 hover:border-gray-700 rounded-xl p-4 transition-colors block group">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white group-hover:text-blue-400 transition-colors truncate">
                        {s.systemName}
                      </div>
                      <div className="text-xs text-gray-500 font-mono">{s.systemCode}</div>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-600">
                    <span>{s._count.environments} envs</span>
                    <span>·</span>
                    <span>{s._count.credentials} creds</span>
                  </div>
                  {(s.techOwner || s.businessOwner) && (
                    <div className="mt-2 text-xs text-gray-600 truncate">
                      {s.techOwner ?? s.businessOwner}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Expiring credentials ────────────────────────────────────── */}
      {canViewCred && expiringCreds.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Credentials ใกล้หมดอายุ
            <span className="text-xs text-gray-500 font-normal">({expiringCreds.length} รายการ)</span>
          </h3>
          <div className="space-y-2">
            {expiringCreds.map((c) => {
              const days = daysUntil(c.expireDate);
              return (
                <div key={c.id} className="flex items-center gap-3 py-2 border-b border-gray-800/60 last:border-0">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white font-medium truncate">{c.credentialName}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-500">{c.system.systemName}</span>
                      <EnvironmentBadge type={c.environment.environmentName} />
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className={`text-xs font-medium ${days !== null && days <= 7 ? "text-red-400" : "text-amber-400"}`}>
                      {days !== null ? (days === 0 ? "หมดอายุวันนี้" : `อีก ${days} วัน`) : "—"}
                    </div>
                    <div className="text-xs text-gray-600 mt-0.5">{c.owner}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Recent systems + Recent reveals ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent systems */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">ระบบที่อัปเดตล่าสุด</h3>
          {recentSystems.length === 0 ? (
            <p className="text-sm text-gray-600">— ยังไม่มีระบบ —</p>
          ) : (
            <div className="space-y-3">
              {recentSystems.map((s) => (
                <Link key={s.id} href={`/systems/${s.id}`}
                  className="flex items-center justify-between gap-3 hover:bg-gray-800/50 -mx-2 px-2 py-1.5 rounded-lg transition-colors">
                  <div className="min-w-0">
                    <div className="text-sm text-white font-medium truncate">{s.systemName}</div>
                    <div className="text-xs text-gray-500 font-mono">{s.systemCode}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className={`text-xs font-medium ${statusColor(s.status)}`}>{s.status}</div>
                    <div className="text-xs text-gray-600">{s.updatedAt.toLocaleDateString("th-TH")}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent reveals */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <Eye className="w-4 h-4 text-red-400" /> Reveal Password ล่าสุด
          </h3>
          {!canViewAudit ? (
            <p className="text-sm text-gray-600">— ต้องการสิทธิ์ audit.view —</p>
          ) : recentReveals.length === 0 ? (
            <p className="text-sm text-gray-600">— ยังไม่มีประวัติ —</p>
          ) : (
            <div className="space-y-2.5">
              {recentReveals.map((log) => {
                const after = log.afterData as Record<string, string> | null;
                return (
                  <div key={log.id} className="flex items-start gap-3 py-1.5 border-b border-gray-800/60 last:border-0">
                    <Clock className="w-3.5 h-3.5 text-gray-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-white">
                        <span className="font-medium">{log.username}</span>
                        {after?.credentialName && <span className="text-gray-400"> → {after.credentialName}</span>}
                        {after?.environment    && <span className="text-gray-500"> [{after.environment}]</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-gray-600">
                          {log.createdAt.toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}
                        </span>
                        {log.ipAddress && <span className="text-xs text-gray-700 font-mono">{log.ipAddress}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Recently updated credentials ────────────────────────────── */}
      {canViewCred && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <KeyRound className="w-4 h-4 text-green-400" /> Credential ที่อัปเดตล่าสุด
          </h3>
          {recentCreds.length === 0 ? (
            <p className="text-sm text-gray-600">— ยังไม่มี Credentials —</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-800 text-left">
                    <th className="pb-2 pr-4 text-gray-500 font-medium">Credential</th>
                    <th className="pb-2 pr-4 text-gray-500 font-medium">ระบบ</th>
                    <th className="pb-2 pr-4 text-gray-500 font-medium">Env</th>
                    <th className="pb-2 pr-4 text-gray-500 font-medium whitespace-nowrap">สถานะ</th>
                    <th className="pb-2 text-gray-500 font-medium whitespace-nowrap">อัปเดตล่าสุด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {recentCreds.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-800/30 transition-colors">
                      <td className="py-2.5 pr-4 text-white font-medium">{c.credentialName}</td>
                      <td className="py-2.5 pr-4 text-gray-400">{c.system.systemName}</td>
                      <td className="py-2.5 pr-4">
                        <EnvironmentBadge type={c.environment.environmentName} />
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-2.5 text-gray-500 whitespace-nowrap">
                        {c.updatedAt.toLocaleDateString("th-TH")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
