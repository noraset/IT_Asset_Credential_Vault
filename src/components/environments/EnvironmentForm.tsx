"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";

export interface EnvFormData {
  environmentName: string;
  webUrl: string;
  apiUrl: string;
  adminUrl: string;
  domain: string;
  publicIp: string;
  localIp: string;
  serverName: string;
  serverType: string;
  port: string;
  databaseName: string;
  sftpPath: string;
  healthCheckUrl: string;
  status: string;
  remark: string;
}

const EMPTY: EnvFormData = {
  environmentName: "DEV", webUrl: "", apiUrl: "", adminUrl: "",
  domain: "", publicIp: "", localIp: "",
  serverName: "", serverType: "", port: "", databaseName: "", sftpPath: "",
  healthCheckUrl: "", status: "ACTIVE", remark: "",
};

const ENV_TYPES = ["DEV", "SIT", "UAT", "PRE_PROD", "PROD"];
const ENV_LABELS: Record<string, string> = {
  DEV: "DEV", SIT: "SIT", UAT: "UAT", PRE_PROD: "Pre-Prod", PROD: "PROD",
};
const SERVER_TYPES = [
  { value: "", label: "— เลือก Server Type —" },
  { value: "WEB_SERVER",  label: "Web Server" },
  { value: "APP_SERVER",  label: "App Server" },
  { value: "API_SERVER",  label: "API Server" },
  { value: "DB_SERVER",   label: "DB Server" },
  { value: "FILE_SERVER", label: "File Server" },
  { value: "REDIS",       label: "Redis" },
  { value: "QUEUE",       label: "Queue" },
  { value: "BATCH_JOB",  label: "Batch Job" },
  { value: "SFTP",        label: "SFTP" },
];

interface Props {
  systemId: string;
  systemName: string;
  envId?: string;
  initialData?: Partial<EnvFormData>;
  mode: "create" | "edit";
}

export default function EnvironmentForm({ systemId, systemName, envId, initialData, mode }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<EnvFormData>({ ...EMPTY, ...initialData });
  const [error, setError] = useState("");

  function set(k: keyof EnvFormData, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const url = mode === "create"
        ? `/api/systems/${systemId}/environments`
        : `/api/environments/${envId}`;
      const method = mode === "create" ? "POST" : "PUT";
      const res = await fetch(url, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "เกิดข้อผิดพลาด");
        return;
      }
      router.push(`/systems/${systemId}`);
      router.refresh();
    });
  }

  const TextField = ({
    label, name, type = "text", placeholder, half,
  }: {
    label: string; name: keyof EnvFormData; type?: string; placeholder?: string; half?: boolean;
  }) => (
    <div className={half ? "" : ""}>
      <label className="block text-xs font-medium text-gray-400 mb-1">{label}</label>
      <input
        type={type} value={form[name]} onChange={(e) => set(name, e.target.value)}
        disabled={pending} placeholder={placeholder}
        className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                   focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40 placeholder-gray-600"
      />
    </div>
  );

  const UrlField = ({ label, name }: { label: string; name: keyof EnvFormData }) => (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">{label}</label>
      <div className="relative">
        <input
          type="url" value={form[name]} onChange={(e) => set(name, e.target.value)}
          disabled={pending} placeholder="https://"
          className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 pr-9 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40 placeholder-gray-600"
        />
        {form[name] && (
          <a href={form[name]} target="_blank" rel="noopener noreferrer"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-400">
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {/* Environment info */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">ข้อมูล Environment</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Environment <span className="text-red-400">*</span>
            </label>
            <select value={form.environmentName} onChange={(e) => set("environmentName", e.target.value)}
              disabled={mode === "edit" || pending}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
              {ENV_TYPES.map((t) => (
                <option key={t} value={t}>{ENV_LABELS[t]}</option>
              ))}
            </select>
            {mode === "edit" && <p className="text-xs text-gray-600 mt-0.5">ไม่สามารถเปลี่ยน Environment type ได้</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">สถานะ</label>
            <select value={form.status} onChange={(e) => set("status", e.target.value)} disabled={pending}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="DEPRECATED">Deprecated</option>
            </select>
          </div>
        </div>
      </div>

      {/* URLs */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">URLs</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {UrlField({ label: "Web URL", name: "webUrl" })}
          {UrlField({ label: "API URL", name: "apiUrl" })}
          {UrlField({ label: "Admin URL", name: "adminUrl" })}
          {UrlField({ label: "Health Check URL", name: "healthCheckUrl" })}
        </div>
      </div>

      {/* Network */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">Network</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TextField({ label: "Domain", name: "domain", placeholder: "example.company.com" })}
          {TextField({ label: "Public IP", name: "publicIp", placeholder: "203.0.113.0" })}
          {TextField({ label: "Local IP", name: "localIp", placeholder: "192.168.1.100" })}
        </div>
      </div>

      {/* Server */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">Server</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TextField({ label: "Server Name", name: "serverName", placeholder: "srv-app-01" })}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Server Type</label>
            <select value={form.serverType} onChange={(e) => set("serverType", e.target.value)} disabled={pending}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
              {SERVER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          {TextField({ label: "Port", name: "port", placeholder: "8080" })}
          {TextField({ label: "Database Name", name: "databaseName", placeholder: "myapp_db" })}
          {TextField({ label: "SFTP Path", name: "sftpPath", placeholder: "/data/uploads" })}
        </div>
      </div>

      {/* Remark */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-3">หมายเหตุ</h3>
        <textarea rows={2} value={form.remark} onChange={(e) => set("remark", e.target.value)}
          disabled={pending} placeholder="หมายเหตุเพิ่มเติม..."
          className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40 placeholder-gray-600 resize-none"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end">
        <button type="button" onClick={() => router.push(`/systems/${systemId}`)} disabled={pending}
          className="px-5 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors disabled:opacity-40">
          ยกเลิก
        </button>
        <button type="submit" disabled={pending}
          className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm transition-colors disabled:opacity-40 min-w-[120px]">
          {pending ? "กำลังบันทึก..." : mode === "create" ? "เพิ่ม Environment" : "บันทึก"}
        </button>
      </div>
    </form>
  );
}
