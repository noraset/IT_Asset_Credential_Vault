"use client";

import { useState, useTransition } from "react";
import { ExternalLink, Pencil, Plus, Power, X } from "lucide-react";

export type ComponentRow = {
  id: string;
  componentName: string;
  componentType: string;
  url: string | null;
  domain: string | null;
  publicIp: string | null;
  localIp: string | null;
  port: string | null;
  serverName: string | null;
  serverType: string | null;
  status: string;
  remark: string | null;
};

type ComponentFormData = {
  componentName: string;
  componentType: string;
  url: string;
  domain: string;
  publicIp: string;
  localIp: string;
  port: string;
  serverName: string;
  serverType: string;
  status: string;
  remark: string;
};

interface Props {
  environmentId: string;
  initialComponents: ComponentRow[];
  canManage: boolean;
}

const EMPTY: ComponentFormData = {
  componentName: "",
  componentType: "FRONTEND_WEB",
  url: "",
  domain: "",
  publicIp: "",
  localIp: "",
  port: "",
  serverName: "",
  serverType: "",
  status: "ACTIVE",
  remark: "",
};

const COMPONENT_TYPES = [
  { value: "FRONTEND_WEB", label: "Frontend Web" },
  { value: "API_SERVICE", label: "API Service" },
  { value: "GATEWAY", label: "Gateway" },
  { value: "BACKOFFICE", label: "Backoffice" },
  { value: "DEMO_WEB", label: "Demo Web" },
  { value: "ADMIN_PORTAL", label: "Admin Portal" },
  { value: "MOBILE_API", label: "Mobile API" },
  { value: "PARTNER_API", label: "Partner API" },
  { value: "INTERNAL_SERVICE", label: "Internal Service" },
  { value: "BATCH_SERVICE", label: "Batch Service" },
  { value: "DATABASE", label: "Database" },
  { value: "REDIS", label: "Redis" },
  { value: "QUEUE", label: "Queue" },
  { value: "SFTP", label: "SFTP" },
  { value: "FILE_STORAGE", label: "File Storage" },
  { value: "OTHER", label: "Other" },
];

const SERVER_TYPES = [
  { value: "", label: "Server Type" },
  { value: "WEB_SERVER", label: "Web Server" },
  { value: "APP_SERVER", label: "App Server" },
  { value: "API_SERVER", label: "API Server" },
  { value: "DB_SERVER", label: "DB Server" },
  { value: "FILE_SERVER", label: "File Server" },
  { value: "REDIS", label: "Redis" },
  { value: "QUEUE", label: "Queue" },
  { value: "BATCH_JOB", label: "Batch Job" },
  { value: "SFTP", label: "SFTP" },
];

const TYPE_LABEL = Object.fromEntries(COMPONENT_TYPES.map((t) => [t.value, t.label]));

function toForm(row: ComponentRow): ComponentFormData {
  return {
    componentName: row.componentName,
    componentType: row.componentType,
    url: row.url ?? "",
    domain: row.domain ?? "",
    publicIp: row.publicIp ?? "",
    localIp: row.localIp ?? "",
    port: row.port ?? "",
    serverName: row.serverName ?? "",
    serverType: row.serverType ?? "",
    status: row.status,
    remark: row.remark ?? "",
  };
}

export default function EnvironmentComponents({ environmentId, initialComponents, canManage }: Props) {
  const [components, setComponents] = useState(initialComponents);
  const [form, setForm] = useState<ComponentFormData>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function set<K extends keyof ComponentFormData>(key: K, value: ComponentFormData[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function beginCreate() {
    setForm(EMPTY);
    setEditingId(null);
    setError("");
    setOpen(true);
  }

  function beginEdit(row: ComponentRow) {
    setForm(toForm(row));
    setEditingId(row.id);
    setError("");
    setOpen(true);
  }

  async function refreshComponents() {
    const res = await fetch(`/api/environments/${environmentId}/components`);
    const data = await res.json();
    setComponents(Array.isArray(data) ? data : []);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const url = editingId ? `/api/components/${editingId}` : `/api/environments/${environmentId}/components`;
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "บันทึก Component ไม่สำเร็จ");
        return;
      }
      await refreshComponents();
      setOpen(false);
      setEditingId(null);
      setForm(EMPTY);
    });
  }

  function disableComponent(id: string) {
    if (!confirm("ปิดใช้งาน Component นี้?")) return;
    startTransition(async () => {
      await fetch(`/api/components/${id}`, { method: "DELETE" });
      await refreshComponents();
    });
  }

  return (
    <div className="mt-4 border-t border-gray-800 pt-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h4 className="text-xs font-semibold text-gray-300">
          Components / Endpoints
          <span className="ml-2 text-gray-600 font-normal">({components.length})</span>
        </h4>
        {canManage && (
          <button
            type="button"
            onClick={beginCreate}
            className="inline-flex items-center gap-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Component
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="mb-4 rounded-lg border border-gray-800 bg-gray-950/40 p-4 space-y-3">
          {error && <div className="text-xs text-red-300 bg-red-900/30 border border-red-800 rounded-lg px-3 py-2">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              value={form.componentName}
              onChange={(e) => set("componentName", e.target.value)}
              required
              disabled={pending}
              placeholder="Component name"
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={form.componentType}
              onChange={(e) => set("componentType", e.target.value)}
              disabled={pending}
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {COMPONENT_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              disabled={pending}
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="DEPRECATED">Deprecated</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input value={form.url} onChange={(e) => set("url", e.target.value)} disabled={pending} placeholder="https://endpoint" className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={form.domain} onChange={(e) => set("domain", e.target.value)} disabled={pending} placeholder="domain" className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={form.publicIp} onChange={(e) => set("publicIp", e.target.value)} disabled={pending} placeholder="public IP" className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={form.localIp} onChange={(e) => set("localIp", e.target.value)} disabled={pending} placeholder="local IP" className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={form.serverName} onChange={(e) => set("serverName", e.target.value)} disabled={pending} placeholder="server name" className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <div className="grid grid-cols-2 gap-3">
              <input value={form.port} onChange={(e) => set("port", e.target.value)} disabled={pending} placeholder="port" className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={form.serverType} onChange={(e) => set("serverType", e.target.value)} disabled={pending} className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500">
                {SERVER_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
              </select>
            </div>
          </div>
          <textarea value={form.remark} onChange={(e) => set("remark", e.target.value)} disabled={pending} rows={2} placeholder="Remark" className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} disabled={pending} className="inline-flex items-center gap-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-colors">
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
            <button type="submit" disabled={pending} className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50">
              {pending ? "Saving..." : editingId ? "Save" : "Add"}
            </button>
          </div>
        </form>
      )}

      {components.length === 0 ? (
        <div className="text-xs text-gray-600 py-4">ยังไม่มี Component ใน Environment นี้</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-left text-gray-500">
                <th className="pb-2 pr-3 font-medium">Component</th>
                <th className="pb-2 pr-3 font-medium">Type</th>
                <th className="pb-2 pr-3 font-medium">URL / Domain</th>
                <th className="pb-2 pr-3 font-medium">Public IP</th>
                <th className="pb-2 pr-3 font-medium">Server</th>
                <th className="pb-2 pr-3 font-medium">Status</th>
                {canManage && <th className="pb-2 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {components.map((component) => (
                <tr key={component.id} className="align-top">
                  <td className="py-2.5 pr-3 text-white font-medium">{component.componentName}</td>
                  <td className="py-2.5 pr-3 text-gray-400 whitespace-nowrap">{TYPE_LABEL[component.componentType] ?? component.componentType}</td>
                  <td className="py-2.5 pr-3 max-w-[240px]">
                    {component.url ? (
                      <a href={component.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 flex items-center gap-1 truncate">
                        <span className="truncate">{component.url.replace(/^https?:\/\//, "")}</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    ) : <span className="text-gray-600">—</span>}
                    {component.domain && <div className="text-gray-500 font-mono truncate">{component.domain}</div>}
                  </td>
                  <td className="py-2.5 pr-3 text-gray-300 font-mono whitespace-nowrap">{component.publicIp ?? "—"}</td>
                  <td className="py-2.5 pr-3 text-gray-400">
                    <div className="font-mono text-gray-300">{component.serverName ?? "—"}</div>
                    {(component.localIp || component.port) && (
                      <div className="text-gray-600 font-mono">{[component.localIp, component.port].filter(Boolean).join(":")}</div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-gray-400">{component.status}</td>
                  {canManage && (
                    <td className="py-2.5">
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => beginEdit(component)} className="p-1.5 bg-gray-800 hover:bg-gray-700 text-gray-400 rounded-lg transition-colors" title="Edit">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => disableComponent(component.id)} className="p-1.5 bg-gray-800 hover:bg-red-900/40 text-gray-400 hover:text-red-300 rounded-lg transition-colors" title="Disable">
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
