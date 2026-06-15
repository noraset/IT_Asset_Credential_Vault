"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { CREDENTIAL_TYPE_OPTIONS } from "./CredentialTypeBadge";

interface FormData {
  systemId: string;
  environmentId: string;
  componentId: string;
  credentialType: string;
  credentialName: string;
  username: string;
  password: string;
  role: string;
  purpose: string;
  owner: string;
  expireDate: string;
  status: string;
  remark: string;
}

const EMPTY: FormData = {
  systemId: "", environmentId: "", componentId: "", credentialType: "TEST_USER",
  credentialName: "", username: "", password: "", role: "", purpose: "",
  owner: "", expireDate: "", status: "ACTIVE", remark: "",
};

type System = { id: string; systemName: string; systemCode: string };
type Env    = { id: string; environmentName: string };
type Component = {
  id: string;
  componentName: string;
  componentType: string;
  domain: string | null;
  url: string | null;
};

interface Props {
  systems: System[];
  credentialId?: string;
  initialData?: Partial<FormData>;
  mode: "create" | "edit";
}

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "DISABLED", label: "Disabled" },
];

export default function CredentialForm({ systems, credentialId, initialData, mode }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<FormData>({ ...EMPTY, ...initialData });
  const [environments, setEnvironments] = useState<Env[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  function set(k: keyof FormData, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  // Load environments when systemId changes
  useEffect(() => {
    if (!form.systemId) return;
    fetch(`/api/systems/${form.systemId}/environments`)
      .then((r) => r.json())
      .then((data: Env[]) => {
        setEnvironments(data);
        if (!data.find((e) => e.id === form.environmentId)) {
          setForm((p) => ({ ...p, environmentId: data[0]?.id ?? "", componentId: "" }));
        }
      });
  }, [form.systemId, form.environmentId]);

  useEffect(() => {
    if (!form.environmentId) return;
    fetch(`/api/environments/${form.environmentId}/components`)
      .then((r) => r.json())
      .then((data: Component[]) => {
        setComponents(data);
        if (form.componentId && !data.find((c) => c.id === form.componentId)) {
          setForm((p) => ({ ...p, componentId: "" }));
        }
      });
  }, [form.environmentId, form.componentId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const url    = mode === "create" ? "/api/credentials" : `/api/credentials/${credentialId}`;
      const method = mode === "create" ? "POST" : "PUT";
      const body   = mode === "edit" && !form.password
        ? { ...form, password: undefined }
        : form;

      const res  = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) { setError(typeof data.error === "string" ? data.error : "เกิดข้อผิดพลาด"); return; }
      router.push("/credentials");
      router.refresh();
    });
  }

  const Field = ({
    label, name, type = "text", required, placeholder, disabled,
  }: {
    label: string; name: keyof FormData; type?: string;
    required?: boolean; placeholder?: string; disabled?: boolean;
  }) => (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input
        type={type} value={form[name]} disabled={disabled || pending}
        onChange={(e) => set(name, e.target.value)} placeholder={placeholder}
        className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                   focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40 placeholder-gray-600"
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {/* System & Environment */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">ระบบและ Environment</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              ระบบ <span className="text-red-400">*</span>
            </label>
            <select value={form.systemId} onChange={(e) => {
              setEnvironments([]);
              setComponents([]);
              setForm((p) => ({ ...p, systemId: e.target.value, environmentId: "", componentId: "" }));
            }}
              disabled={mode === "edit" || pending}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
              <option value="">— เลือกระบบ —</option>
              {systems.map((s) => (
                <option key={s.id} value={s.id}>{s.systemName} ({s.systemCode})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Environment <span className="text-red-400">*</span>
            </label>
            <select value={form.environmentId} onChange={(e) => {
              setComponents([]);
              setForm((p) => ({ ...p, environmentId: e.target.value, componentId: "" }));
            }}
              disabled={!form.systemId || pending}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
              <option value="">— เลือก Environment —</option>
              {environments.map((e) => (
                <option key={e.id} value={e.id}>{e.environmentName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Component / Endpoint <span className="text-gray-600 font-normal">(optional)</span>
            </label>
            <select value={form.componentId} onChange={(e) => set("componentId", e.target.value)}
              disabled={!form.environmentId || pending}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
              <option value="">Environment Level</option>
              {components.map((component) => (
                <option key={component.id} value={component.id}>
                  {component.componentName}{component.domain ? ` (${component.domain})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Credential info */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">ข้อมูล Credential</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              ประเภท <span className="text-red-400">*</span>
            </label>
            <select value={form.credentialType} onChange={(e) => set("credentialType", e.target.value)} disabled={pending}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
              {CREDENTIAL_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          {Field({ label: "ชื่อ Credential", name: "credentialName", required: true, placeholder: "เช่น Admin User SIT" })}
          {Field({ label: "Username", name: "username", required: true, placeholder: "username หรือ email" })}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Password / Secret{mode === "create" && <span className="text-red-400 ml-0.5">*</span>}
              {mode === "edit" && <span className="text-gray-600 ml-1 font-normal">(เว้นว่างหากไม่เปลี่ยน)</span>}
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                required={mode === "create"}
                disabled={pending}
                placeholder="รหัสผ่านหรือ secret key"
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 pr-10 text-sm
                           focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40 placeholder-gray-600"
              />
              <button type="button" onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200">
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ownership & Purpose */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">เจ้าของและวัตถุประสงค์</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Field({ label: "Owner", name: "owner", required: true, placeholder: "ชื่อเจ้าของ / ผู้รับผิดชอบ" })}
          {Field({ label: "Role (ใน System นั้น)", name: "role", placeholder: "เช่น admin, viewer" })}
          {Field({ label: "วัตถุประสงค์", name: "purpose", placeholder: "เช่น ใช้ทดสอบ Login" })}
        </div>
      </div>

      {/* Status & Expiry */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">สถานะและวันหมดอายุ</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">สถานะ</label>
            <select value={form.status} onChange={(e) => set("status", e.target.value)} disabled={pending}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {Field({ label: "วันหมดอายุ", name: "expireDate", type: "date" })}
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

      <div className="flex gap-3 justify-end">
        <button type="button" onClick={() => router.push("/credentials")} disabled={pending}
          className="px-5 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors disabled:opacity-40">
          ยกเลิก
        </button>
        <button type="submit" disabled={pending}
          className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm transition-colors disabled:opacity-40 min-w-[130px]">
          {pending ? "กำลังบันทึก..." : mode === "create" ? "บันทึก Credential" : "บันทึก"}
        </button>
      </div>
    </form>
  );
}
