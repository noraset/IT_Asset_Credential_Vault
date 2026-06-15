"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Search, Plus, SlidersHorizontal, ChevronLeft, ChevronRight, AlertTriangle, Download } from "lucide-react";
import CredentialTypeBadge, { CREDENTIAL_TYPE_OPTIONS } from "@/components/credentials/CredentialTypeBadge";
import CredentialStatusBadge from "@/components/credentials/CredentialStatusBadge";
import CredentialActions from "@/components/credentials/CredentialActions";
import EnvironmentBadge from "@/components/environments/EnvironmentBadge";

type System = { id: string; systemName: string; systemCode: string };

interface Credential {
  id: string;
  credentialType: string;
  credentialName: string;
  username: string;
  role: string | null;
  owner: string;
  expireDate: string | null;
  status: string;
  system: { id: string; systemName: string; systemCode: string };
  environment: { id: string; environmentName: string };
  component: {
    id: string;
    componentName: string;
    componentType: string;
    url: string | null;
    domain: string | null;
    publicIp: string | null;
  } | null;
}

interface Props {
  systems: System[];
  canCreate: boolean;
  canEdit: boolean;
  canDisable: boolean;
  canReveal: boolean;
  canRevealProd: boolean;
  canCopy: boolean;
  canExport: boolean;
}

const STATUS_OPTIONS = [
  { value: "", label: "ทุกสถานะ" },
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "DISABLED", label: "Disabled" },
];

const TYPE_OPTIONS = [
  { value: "", label: "ทุกประเภท" },
  ...CREDENTIAL_TYPE_OPTIONS,
];

const PROD_ENVS = ["PROD", "PRE_PROD"];

export default function CredentialVault({
  systems, canCreate, canEdit, canDisable, canReveal, canRevealProd, canCopy, canExport,
}: Props) {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [search, setSearch]     = useState("");
  const [systemId, setSystemId] = useState("");
  const [type, setType]         = useState("");
  const [status, setStatus]     = useState("");
  const [overdue, setOverdue]   = useState(false);

  const limit = 20;

  const fetchCredentials = useCallback(async (pg = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search)   params.set("search", search);
      if (systemId) params.set("systemId", systemId);
      if (type)     params.set("type", type);
      if (status)   params.set("status", status);
      if (overdue)  params.set("overdue", "true");
      params.set("page", String(pg));
      params.set("limit", String(limit));
      const res = await fetch(`/api/credentials?${params}`);
      const data = await res.json();
      setCredentials(data.credentials ?? []);
      setTotal(data.total ?? 0);
      setPage(pg);
    } finally {
      setLoading(false);
    }
  }, [search, systemId, type, status, overdue]);

  useEffect(() => {
    const timeout = window.setTimeout(() => { void fetchCredentials(1); }, 0);
    return () => window.clearTimeout(timeout);
  }, [fetchCredentials]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchCredentials(1);
  }

  const totalPages = Math.ceil(total / limit);

  async function handleDisable(id: string, currentStatus: string) {
    const newStatus = currentStatus === "DISABLED" ? "ACTIVE" : "DISABLED";
    await fetch(`/api/credentials/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchCredentials(page);
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <form onSubmit={handleSearch} className="flex flex-wrap gap-3 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อ, username, owner..."
            className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg pl-9 pr-4 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-600"
          />
        </div>

        <select value={systemId} onChange={(e) => setSystemId(e.target.value)}
          className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">ทุกระบบ</option>
          {systems.map((s) => (
            <option key={s.id} value={s.id}>{s.systemName} ({s.systemCode})</option>
          ))}
        </select>

        <select value={type} onChange={(e) => setType(e.target.value)}
          className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500">
          {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500">
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        <button type="submit"
          className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg transition-colors">
          <SlidersHorizontal className="w-4 h-4" /> ค้นหา
        </button>

        <div className="flex items-center gap-2 ml-auto">
          {canExport && (
            <a href="/api/export/credentials"
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg transition-colors border border-gray-700">
              <Download className="w-4 h-4" /> Export CSV
            </a>
          )}
          {canCreate && (
            <Link href="/credentials/new"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors">
              <Plus className="w-4 h-4" /> เพิ่ม Credential
            </Link>
          )}
        </div>
      </form>

      {/* Quick filters */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setOverdue((v) => !v)}
          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
            overdue
              ? "bg-red-500/20 border-red-500/50 text-red-400"
              : "bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200"
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          หมดอายุแล้ว
        </button>
      </div>

      {/* Stats */}
      <p className="text-xs text-gray-500">
        {loading ? "กำลังโหลด..." : `พบ ${total} รายการ`}
      </p>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {credentials.length === 0 && !loading ? (
          <div className="text-center py-16 text-gray-600">
            <span className="text-4xl mb-3 block">🔑</span>
            <p className="text-sm">ไม่พบ Credential</p>
            {canCreate && (
              <Link href="/credentials/new" className="text-xs text-blue-400 hover:text-blue-300 mt-2 inline-block">
                + เพิ่ม Credential แรก
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-left">
                  <th className="px-4 py-3 text-xs font-medium text-gray-400 whitespace-nowrap">ระบบ / Env / Component</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400 whitespace-nowrap">ประเภท</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400">ชื่อ</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400">Username</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400">Owner</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400 whitespace-nowrap">หมดอายุ</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400">สถานะ</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400 min-w-[260px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {credentials.map((cred) => {
                  const isProd = PROD_ENVS.includes(cred.environment.environmentName);
                  return (
                    <tr key={cred.id} className="hover:bg-gray-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-white text-xs whitespace-nowrap">{cred.system.systemName}</div>
                        <div className="mt-1 flex items-center gap-2">
                          <EnvironmentBadge type={cred.environment.environmentName} />
                        </div>
                        <div className="text-xs text-gray-500 mt-1 max-w-[220px] truncate">
                          {cred.component
                            ? `${cred.component.componentName}${cred.component.domain ? ` · ${cred.component.domain}` : ""}`
                            : "Environment Level"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <CredentialTypeBadge type={cred.credentialType} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-white text-xs font-medium">{cred.credentialName}</div>
                        {cred.role && <div className="text-gray-500 text-xs">{cred.role}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <code className="text-xs text-gray-300 font-mono">{cred.username}</code>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{cred.owner}</td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {cred.expireDate
                          ? <span className={new Date(cred.expireDate) < new Date() ? "text-red-400" : "text-gray-400"}>
                              {new Date(cred.expireDate).toLocaleDateString("th-TH")}
                            </span>
                          : <span className="text-gray-600">—</span>
                        }
                      </td>
                      <td className="px-4 py-3">
                        <CredentialStatusBadge status={cred.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <CredentialActions
                            credentialId={cred.id}
                            username={cred.username}
                            canReveal={canReveal}
                            canCopy={canCopy}
                            isProd={isProd}
                            canRevealProd={canRevealProd}
                          />
                          {canEdit && (
                            <Link href={`/credentials/${cred.id}/edit`}
                              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors">
                              แก้ไข
                            </Link>
                          )}
                          {canDisable && (
                            <button
                              onClick={() => handleDisable(cred.id, cred.status)}
                              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors">
                              {cred.status === "DISABLED" ? "เปิดใช้" : "ปิดใช้"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-xs text-gray-500">หน้า {page} / {totalPages}</span>
          <div className="flex gap-2">
            <button onClick={() => fetchCredentials(page - 1)} disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-1.5 bg-gray-900 border border-gray-700 text-gray-400 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-800 transition-colors">
              <ChevronLeft className="w-3.5 h-3.5" /> ก่อนหน้า
            </button>
            <button onClick={() => fetchCredentials(page + 1)} disabled={page >= totalPages}
              className="flex items-center gap-1 px-3 py-1.5 bg-gray-900 border border-gray-700 text-gray-400 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-800 transition-colors">
              ถัดไป <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
