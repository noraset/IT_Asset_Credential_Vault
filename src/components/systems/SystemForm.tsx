"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";

interface SystemFormData {
  systemName: string;
  systemCode: string;
  description: string;
  businessOwner: string;
  techOwner: string;
  supportTeam: string;
  repositoryLink: string;
  clickupLink: string;
  documentLink: string;
  status: "ACTIVE" | "INACTIVE" | "DEPRECATED";
  remark: string;
}

const EMPTY: SystemFormData = {
  systemName: "", systemCode: "", description: "",
  businessOwner: "", techOwner: "", supportTeam: "",
  repositoryLink: "", clickupLink: "", documentLink: "",
  status: "ACTIVE", remark: "",
};

interface Props {
  initialData?: Partial<SystemFormData>;
  systemId?: string;
  mode: "create" | "edit";
}

type FieldErrors = Record<string, string[]>;

export default function SystemForm({ initialData, systemId, mode }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<SystemFormData>({ ...EMPTY, ...initialData });
  const [serverError, setServerError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function set(key: keyof SystemFormData, value: string) {
    setForm((p) => ({ ...p, [key]: value }));
    setFieldErrors((p) => { const n = { ...p }; delete n[key]; return n; });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");
    startTransition(async () => {
      const url = mode === "create" ? "/api/systems" : `/api/systems/${systemId}`;
      const method = mode === "create" ? "POST" : "PUT";
      const res = await fetch(url, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error?.fieldErrors) setFieldErrors(data.error.fieldErrors);
        else setServerError(typeof data.error === "string" ? data.error : "เกิดข้อผิดพลาด");
        return;
      }
      router.push(mode === "create" ? `/systems/${data.id}` : `/systems/${systemId}`);
      router.refresh();
    });
  }

  const Field = ({
    label, name, type = "text", placeholder, required, disabled,
    hint,
  }: {
    label: string; name: keyof SystemFormData; type?: string;
    placeholder?: string; required?: boolean; disabled?: boolean; hint?: string;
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
      {hint && <p className="text-xs text-gray-600 mt-0.5">{hint}</p>}
      {fieldErrors[name]?.map((e) => <p key={e} className="text-xs text-red-400 mt-0.5">{e}</p>)}
    </div>
  );

  const LinkField = ({ label, name }: { label: string; name: keyof SystemFormData }) => (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">{label}</label>
      <div className="relative">
        <input
          type="url" value={form[name]} disabled={pending}
          onChange={(e) => set(name, e.target.value)}
          placeholder="https://"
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
      {fieldErrors[name]?.map((e) => <p key={e} className="text-xs text-red-400 mt-0.5">{e}</p>)}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {serverError && (
        <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm rounded-lg px-4 py-3">
          {serverError}
        </div>
      )}

      {/* Basic info */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">ข้อมูลหลัก</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Field({ label: "ชื่อระบบ", name: "systemName", required: true, placeholder: "ชื่อระบบภาษาไทยหรืออังกฤษ" })}
          {Field({
            label: "System Code", name: "systemCode", required: true,
            placeholder: "MY_SYSTEM_01",
            disabled: mode === "edit",
            hint: mode === "create" ? "ตัวพิมพ์ใหญ่ ตัวเลข _ - (ไม่สามารถเปลี่ยนได้ภายหลัง)" : undefined,
          })}
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1">คำอธิบาย</label>
          <textarea
            rows={3} value={form.description} disabled={pending}
            onChange={(e) => set("description", e.target.value)}
            placeholder="อธิบายระบบโดยย่อ..."
            className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40 placeholder-gray-600 resize-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1">สถานะ</label>
          <select value={form.status} onChange={(e) => set("status", e.target.value as SystemFormData["status"])} disabled={pending}
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40">
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="DEPRECATED">Deprecated</option>
          </select>
        </div>
      </div>

      {/* Ownership */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">เจ้าของระบบ</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Field({ label: "Business Owner", name: "businessOwner", placeholder: "ชื่อ หรือแผนก" })}
          {Field({ label: "Tech Owner", name: "techOwner", placeholder: "ชื่อ Developer หลัก" })}
          {Field({ label: "Support Team", name: "supportTeam", placeholder: "ทีม Support" })}
        </div>
      </div>

      {/* Links */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">Links</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {LinkField({ label: "Repository Link", name: "repositoryLink" })}
          {LinkField({ label: "ClickUp Link", name: "clickupLink" })}
          {LinkField({ label: "Document Link", name: "documentLink" })}
        </div>
      </div>

      {/* Remark */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">หมายเหตุ</h3>
        <textarea
          rows={2} value={form.remark} disabled={pending}
          onChange={(e) => set("remark", e.target.value)}
          placeholder="หมายเหตุเพิ่มเติม..."
          className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40 placeholder-gray-600 resize-none"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end">
        <button type="button" onClick={() => router.back()} disabled={pending}
          className="px-5 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors disabled:opacity-40">
          ยกเลิก
        </button>
        <button type="submit" disabled={pending}
          className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm transition-colors disabled:opacity-40 min-w-[100px]">
          {pending ? "กำลังบันทึก..." : mode === "create" ? "เพิ่มระบบ" : "บันทึก"}
        </button>
      </div>
    </form>
  );
}
