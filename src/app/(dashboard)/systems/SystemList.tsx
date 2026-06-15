"use client";

import { useState, useCallback, useTransition, useEffect } from "react";
import Link from "next/link";
import { Search, Plus, Eye, Pencil, Trash2, ChevronLeft, ChevronRight, Server, KeyRound, Clock, Download } from "lucide-react";
import StatusBadge from "@/components/systems/StatusBadge";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

type System = {
  id: string;
  systemName: string;
  systemCode: string;
  businessOwner: string | null;
  techOwner: string | null;
  status: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { environments: number; credentials: number };
};

interface Props {
  permissions: string[];
}

const STATUS_OPTIONS = [
  { value: "", label: "ทุกสถานะ" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "DEPRECATED", label: "Deprecated" },
];

export default function SystemList({ permissions }: Props) {
  const [systems, setSystems] = useState<System[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch]         = useState("");
  const [status, setStatus]         = useState("");
  const [recentDays, setRecentDays] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const canCreate    = hasPermission(permissions, PERMISSIONS.SYSTEM_CREATE);
  const canEdit      = hasPermission(permissions, PERMISSIONS.SYSTEM_EDIT);
  const canDelete    = hasPermission(permissions, PERMISSIONS.SYSTEM_DELETE);
  const canExport    = hasPermission(permissions, PERMISSIONS.EXPORT_SYSTEM);
  const LIMIT = 20;

  const fetchSystems = useCallback(
    (p: number, q: string, s: string, days: number) => {
      startTransition(async () => {
        const params = new URLSearchParams({
          page: String(p), limit: String(LIMIT),
          ...(q    ? { search: q }              : {}),
          ...(s    ? { status: s }              : {}),
          ...(days ? { updatedWithin: String(days) } : {}),
        });
        const res = await fetch(`/api/systems?${params}`);
        const data = await res.json();
        setSystems(data.systems ?? []);
        setTotal(data.total ?? 0);
      });
    },
    []
  );

  useEffect(() => { fetchSystems(1, "", "", 0); }, [fetchSystems]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    fetchSystems(1, search, status, recentDays);
  }

  function handleStatusChange(s: string) {
    setStatus(s);
    setPage(1);
    fetchSystems(1, search, s, recentDays);
  }

  function toggleRecentDays(days: number) {
    const next = recentDays === days ? 0 : days;
    setRecentDays(next);
    setPage(1);
    fetchSystems(1, search, status, next);
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`ลบระบบ "${name}" ใช่หรือไม่?\n\nการดำเนินการนี้ไม่สามารถย้อนกลับได้`)) return;
    startTransition(async () => {
      await fetch(`/api/systems/${id}`, { method: "DELETE" });
      fetchSystems(page, search, status, recentDays);
    });
  }

  function handlePage(p: number) {
    setPage(p);
    fetchSystems(p, search, status, recentDays);
  }

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">ระบบ (Systems)</h2>
          <p className="text-sm text-gray-400 mt-0.5">ระบบทั้งหมด {total} รายการ</p>
        </div>
        <div className="flex items-center gap-2">
          {canExport && (
            <a href="/api/export/systems"
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg transition-colors border border-gray-700">
              <Download className="w-4 h-4" /> Export CSV
            </a>
          )}
          {canCreate && (
            <Link href="/systems/new"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors">
              <Plus className="w-4 h-4" /> เพิ่มระบบ
            </Link>
          )}
        </div>
      </div>

      {/* Search + Filter */}
      <form onSubmit={handleSearch} className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อระบบ, Code, Owner..."
            className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg pl-9 pr-4 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-600"
          />
        </div>
        <select value={status} onChange={(e) => handleStatusChange(e.target.value)}
          className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <button type="submit"
          className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
          ค้นหา
        </button>
      </form>

      {/* Quick filters */}
      <div className="flex flex-wrap gap-2">
        {[7, 30].map((days) => (
          <button
            key={days}
            type="button"
            onClick={() => toggleRecentDays(days)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
              recentDays === days
                ? "bg-blue-500/20 border-blue-500/50 text-blue-400"
                : "bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            อัปเดตใน {days} วัน
          </button>
        ))}
      </div>

      {/* Table */}
      <div className={`bg-gray-900 border border-gray-800 rounded-xl overflow-hidden transition-opacity ${isPending ? "opacity-60" : ""}`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wide">
              <th className="text-left px-5 py-3">ชื่อระบบ</th>
              <th className="text-left px-5 py-3">Code</th>
              <th className="text-left px-5 py-3">Business Owner</th>
              <th className="text-left px-5 py-3">Tech Owner</th>
              <th className="text-left px-5 py-3 text-center">Env</th>
              <th className="text-left px-5 py-3 text-center">Cred</th>
              <th className="text-left px-5 py-3">สถานะ</th>
              <th className="text-left px-5 py-3">อัปเดตล่าสุด</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {systems.map((s) => (
              <tr key={s.id} className="hover:bg-gray-800/40 transition-colors">
                <td className="px-5 py-3">
                  <div className="font-medium text-white">{s.systemName}</div>
                  {s.description && (
                    <div className="text-xs text-gray-500 mt-0.5 truncate max-w-[200px]">{s.description}</div>
                  )}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-blue-400">{s.systemCode}</td>
                <td className="px-5 py-3 text-gray-300 text-xs">{s.businessOwner || "—"}</td>
                <td className="px-5 py-3 text-gray-300 text-xs">{s.techOwner || "—"}</td>
                <td className="px-5 py-3 text-center">
                  <span className="flex items-center justify-center gap-1 text-xs text-gray-400">
                    <Server className="w-3 h-3" />{s._count.environments}
                  </span>
                </td>
                <td className="px-5 py-3 text-center">
                  <span className="flex items-center justify-center gap-1 text-xs text-gray-400">
                    <KeyRound className="w-3 h-3" />{s._count.credentials}
                  </span>
                </td>
                <td className="px-5 py-3"><StatusBadge status={s.status} /></td>
                <td className="px-5 py-3 text-xs text-gray-500">
                  {new Date(s.updatedAt).toLocaleDateString("th-TH")}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <Link href={`/systems/${s.id}`}
                      className="text-gray-400 hover:text-white p-1 rounded transition-colors" title="ดูรายละเอียด">
                      <Eye className="w-3.5 h-3.5" />
                    </Link>
                    {canEdit && (
                      <Link href={`/systems/${s.id}/edit`}
                        className="text-gray-400 hover:text-white p-1 rounded transition-colors" title="แก้ไข">
                        <Pencil className="w-3.5 h-3.5" />
                      </Link>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => handleDelete(s.id, s.systemName)}
                        disabled={isPending}
                        className="text-gray-400 hover:text-red-400 p-1 rounded transition-colors disabled:opacity-40"
                        title="ลบระบบ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {systems.length === 0 && !isPending && (
          <div className="text-center py-16 text-gray-500">
            <Server className="w-8 h-8 mx-auto mb-2 opacity-40" />
            {search || status ? "ไม่พบระบบที่ตรงกับการค้นหา" : "ยังไม่มีระบบ กดปุ่ม 'เพิ่มระบบ' เพื่อเริ่มต้น"}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 text-xs">
            แสดง {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} จาก {total} รายการ
          </span>
          <div className="flex gap-1">
            <button onClick={() => handlePage(page - 1)} disabled={page <= 1}
              className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .reduce<(number | "…")[]>((acc, p, i, arr) => {
                if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("…");
                acc.push(p); return acc;
              }, [])
              .map((p, i) =>
                p === "…" ? (
                  <span key={`e${i}`} className="px-3 py-2 text-gray-600 text-xs">…</span>
                ) : (
                  <button key={p} onClick={() => handlePage(p as number)}
                    className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${page === p ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}>
                    {p}
                  </button>
                )
              )}
            <button onClick={() => handlePage(page + 1)} disabled={page >= totalPages}
              className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
