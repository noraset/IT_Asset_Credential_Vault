"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from "lucide-react";

type System = { id: string; systemName: string; systemCode: string };

interface AuditEntry {
  id: string;
  username: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  ipAddress: string | null;
  reason: string | null;
  beforeData: unknown;
  afterData: unknown;
  createdAt: string;
  system:      { id: string; systemName: string } | null;
  environment: { id: string; environmentName: string } | null;
  credential:  { id: string; credentialName: string } | null;
}

const ACTION_OPTIONS = [
  "LOGIN", "LOGOUT",
  "CREATE_SYSTEM", "UPDATE_SYSTEM", "DISABLE_SYSTEM",
  "CREATE_ENVIRONMENT", "UPDATE_ENVIRONMENT", "DISABLE_ENVIRONMENT",
  "CREATE_CREDENTIAL", "UPDATE_CREDENTIAL", "DISABLE_CREDENTIAL",
  "REVEAL_PASSWORD", "COPY_PASSWORD",
  "EXPORT_DATA", "CHANGE_PERMISSION", "VIEW_SYSTEM_DETAIL",
];

const ACTION_LABEL: Record<string, string> = {
  LOGIN: "Login", LOGOUT: "Logout",
  VIEW_SYSTEM_DETAIL: "ดูรายละเอียด System",
  CREATE_SYSTEM: "สร้าง System", UPDATE_SYSTEM: "แก้ไข System", DISABLE_SYSTEM: "ปิด System",
  CREATE_ENVIRONMENT: "สร้าง Env", UPDATE_ENVIRONMENT: "แก้ไข Env", DISABLE_ENVIRONMENT: "ปิด Env",
  CREATE_CREDENTIAL: "สร้าง Credential", UPDATE_CREDENTIAL: "แก้ไข Credential", DISABLE_CREDENTIAL: "ปิด Credential",
  REVEAL_PASSWORD: "Reveal Password", COPY_PASSWORD: "Copy Password",
  EXPORT_DATA: "Export Data", CHANGE_PERMISSION: "เปลี่ยน Permission",
};

const ACTION_STYLE: Record<string, string> = {
  LOGIN:              "bg-gray-700/60 text-gray-300 border-gray-600",
  LOGOUT:             "bg-gray-700/60 text-gray-400 border-gray-600",
  VIEW_SYSTEM_DETAIL: "bg-gray-700/60 text-gray-400 border-gray-600",
  CREATE_SYSTEM:       "bg-green-500/20 text-green-400 border-green-500/30",
  CREATE_ENVIRONMENT:  "bg-green-500/20 text-green-400 border-green-500/30",
  CREATE_CREDENTIAL:   "bg-green-500/20 text-green-400 border-green-500/30",
  UPDATE_SYSTEM:       "bg-blue-500/20 text-blue-400 border-blue-500/30",
  UPDATE_ENVIRONMENT:  "bg-blue-500/20 text-blue-400 border-blue-500/30",
  UPDATE_CREDENTIAL:   "bg-blue-500/20 text-blue-400 border-blue-500/30",
  DISABLE_SYSTEM:      "bg-amber-500/20 text-amber-400 border-amber-500/30",
  DISABLE_ENVIRONMENT: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  DISABLE_CREDENTIAL:  "bg-amber-500/20 text-amber-400 border-amber-500/30",
  REVEAL_PASSWORD:     "bg-red-500/20 text-red-400 border-red-500/30",
  COPY_PASSWORD:       "bg-orange-500/20 text-orange-400 border-orange-500/30",
  EXPORT_DATA:         "bg-purple-500/20 text-purple-400 border-purple-500/30",
  CHANGE_PERMISSION:   "bg-purple-500/20 text-purple-400 border-purple-500/30",
};

function ActionBadge({ action }: { action: string }) {
  const cls = ACTION_STYLE[action] ?? "bg-gray-700/60 text-gray-400 border-gray-600";
  return (
    <span className={`text-xs px-2 py-0.5 rounded border font-medium whitespace-nowrap ${cls}`}>
      {ACTION_LABEL[action] ?? action}
    </span>
  );
}

function DataPreview({ data, label }: { data: unknown; label: string }) {
  const [open, setOpen] = useState(false);
  if (!data || (typeof data === "object" && Object.keys(data as object).length === 0)) return null;
  return (
    <div className="mt-2">
      <button onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors">
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {label}
      </button>
      {open && (
        <pre className="mt-1.5 text-xs bg-gray-950 text-gray-400 rounded-lg p-3 overflow-x-auto max-w-lg border border-gray-800 font-mono">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}

interface Props { systems: System[] }

export default function AuditLogList({ systems }: Props) {
  const [logs, setLogs]     = useState<AuditEntry[]>([]);
  const [total, setTotal]   = useState(0);
  const [page, setPage]     = useState(1);
  const [loading, setLoading] = useState(false);

  const [username, setUsername]     = useState("");
  const [action, setAction]         = useState("");
  const [systemId, setSystemId]     = useState("");
  const [dateFrom, setDateFrom]     = useState("");
  const [dateTo, setDateTo]         = useState("");

  const limit = 50;

  const fetchLogs = useCallback(async (pg = 1) => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (username) p.set("username", username);
      if (action)   p.set("action", action);
      if (systemId) p.set("systemId", systemId);
      if (dateFrom) p.set("dateFrom", dateFrom);
      if (dateTo)   p.set("dateTo", dateTo);
      p.set("page", String(pg));
      p.set("limit", String(limit));

      const res  = await fetch(`/api/audit-logs?${p}`);
      const data = await res.json();
      setLogs(data.logs ?? []);
      setTotal(data.total ?? 0);
      setPage(pg);
    } finally {
      setLoading(false);
    }
  }, [username, action, systemId, dateFrom, dateTo]);

  useEffect(() => { fetchLogs(1); }, [fetchLogs]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchLogs(1);
  }

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <form onSubmit={handleSearch} className="flex flex-wrap gap-3 items-end">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
            placeholder="ค้นหา username..."
            className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg pl-9 pr-4 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-600" />
        </div>

        <select value={action} onChange={(e) => setAction(e.target.value)}
          className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">ทุก Action</option>
          {ACTION_OPTIONS.map((a) => <option key={a} value={a}>{ACTION_LABEL[a] ?? a}</option>)}
        </select>

        <select value={systemId} onChange={(e) => setSystemId(e.target.value)}
          className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">ทุกระบบ</option>
          {systems.map((s) => <option key={s.id} value={s.id}>{s.systemName} ({s.systemCode})</option>)}
        </select>

        <div className="flex items-center gap-2">
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
            className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <span className="text-gray-600 text-sm">—</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
            className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <button type="submit"
          className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg transition-colors">
          <SlidersHorizontal className="w-4 h-4" /> ค้นหา
        </button>

        {(username || action || systemId || dateFrom || dateTo) && (
          <button type="button" onClick={() => {
            setUsername(""); setAction(""); setSystemId(""); setDateFrom(""); setDateTo("");
          }}
            className="text-xs text-gray-500 hover:text-gray-300 px-3 py-2 rounded-lg transition-colors">
            ล้างตัวกรอง
          </button>
        )}
      </form>

      <p className="text-xs text-gray-500">{loading ? "กำลังโหลด..." : `พบ ${total.toLocaleString()} รายการ`}</p>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {logs.length === 0 && !loading ? (
          <div className="text-center py-16 text-gray-600">
            <p className="text-sm">ไม่พบรายการ Audit Log</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-left">
                  <th className="px-4 py-3 text-xs font-medium text-gray-400 whitespace-nowrap">เวลา</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400">User</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400 whitespace-nowrap">Action</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400">เป้าหมาย</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400">IP</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-400">รายละเอียด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-800/30 transition-colors align-top">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-xs text-gray-300">
                        {new Date(log.createdAt).toLocaleDateString("th-TH", { dateStyle: "short" })}
                      </div>
                      <div className="text-xs text-gray-500 font-mono">
                        {new Date(log.createdAt).toLocaleTimeString("th-TH", { timeStyle: "medium" })}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span className="text-xs font-medium text-white">{log.username}</span>
                    </td>

                    <td className="px-4 py-3">
                      <ActionBadge action={log.action} />
                    </td>

                    <td className="px-4 py-3 text-xs text-gray-400">
                      {log.system && (
                        <div className="text-gray-300 font-medium">{log.system.systemName}</div>
                      )}
                      {log.environment && (
                        <div className="text-gray-500">{log.environment.environmentName}</div>
                      )}
                      {log.credential && (
                        <div className="text-gray-500">{log.credential.credentialName}</div>
                      )}
                      {!log.system && !log.environment && !log.credential && (
                        <span className="text-gray-700">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-600 font-mono">{log.ipAddress ?? "—"}</span>
                    </td>

                    <td className="px-4 py-3">
                      {log.reason && (
                        <p className="text-xs text-gray-400 mb-1">{log.reason}</p>
                      )}
                      <DataPreview data={log.afterData}  label="After" />
                      <DataPreview data={log.beforeData} label="Before" />
                    </td>
                  </tr>
                ))}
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
            <button onClick={() => fetchLogs(page - 1)} disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-1.5 bg-gray-900 border border-gray-700 text-gray-400 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-800 transition-colors">
              <ChevronLeft className="w-3.5 h-3.5" /> ก่อนหน้า
            </button>
            <button onClick={() => fetchLogs(page + 1)} disabled={page >= totalPages}
              className="flex items-center gap-1 px-3 py-1.5 bg-gray-900 border border-gray-700 text-gray-400 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-800 transition-colors">
              ถัดไป <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
