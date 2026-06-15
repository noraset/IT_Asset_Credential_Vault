"use client";

import { useState } from "react";
import { Plus, Pencil, Ban, Check, X } from "lucide-react";
import { ROLE_LABELS } from "@/lib/permissions";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  name: string;
  email: string;
  username: string;
  status: string;
  lastLoginAt: Date | string | null;
  createdAt: Date | string;
  role: { id: string; roleName: string };
};

type Role = { id: string; roleName: string };

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: "bg-green-500/20 text-green-400 border-green-500/30",
  INACTIVE: "bg-gray-700 text-gray-400 border-gray-600",
  SUSPENDED: "bg-red-500/20 text-red-400 border-red-500/30",
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active", INACTIVE: "Inactive", SUSPENDED: "Suspended",
};

export default function UserManagement({
  initialUsers, roles, currentUserId,
}: {
  initialUsers: User[];
  roles: Role[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "", email: "", username: "", password: "", roleId: roles[0]?.id ?? "",
  });

  function openCreate() {
    setEditUser(null);
    setForm({ name: "", email: "", username: "", password: "", roleId: roles[0]?.id ?? "" });
    setError("");
    setShowModal(true);
  }

  function openEdit(u: User) {
    setEditUser(u);
    setForm({ name: u.name, email: u.email, username: u.username, password: "", roleId: u.role.id });
    setError("");
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const url = editUser ? `/api/users/${editUser.id}` : "/api/users";
      const method = editUser ? "PUT" : "POST";
      const body = editUser
        ? { name: form.name, email: form.email, roleId: form.roleId, ...(form.password ? { password: form.password } : {}) }
        : form;
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "เกิดข้อผิดพลาด"); return; }
      router.refresh();
      setShowModal(false);
    } finally {
      setLoading(false);
    }
  }

  async function toggleStatus(u: User) {
    if (u.id === currentUserId) return;
    const newStatus = u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    await fetch(`/api/users/${u.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">จัดการ User</h2>
          <p className="text-sm text-gray-400 mt-0.5">ผู้ใช้งานทั้งหมด {initialUsers.length} คน</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-4 h-4" /> เพิ่ม User
        </button>
      </div>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wide">
              <th className="text-left px-5 py-3">ชื่อ</th>
              <th className="text-left px-5 py-3">Username</th>
              <th className="text-left px-5 py-3">Email</th>
              <th className="text-left px-5 py-3">Role</th>
              <th className="text-left px-5 py-3">สถานะ</th>
              <th className="text-left px-5 py-3">เข้าสู่ระบบล่าสุด</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {initialUsers.map((u) => (
              <tr key={u.id} className="hover:bg-gray-800/50 transition-colors">
                <td className="px-5 py-3 text-white font-medium">{u.name}</td>
                <td className="px-5 py-3 text-gray-300 font-mono text-xs">{u.username}</td>
                <td className="px-5 py-3 text-gray-400 text-xs">{u.email}</td>
                <td className="px-5 py-3">
                  <span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded border border-gray-700">
                    {ROLE_LABELS[u.role.roleName] ?? u.role.roleName}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded border ${STATUS_BADGE[u.status] ?? ""}`}>
                    {STATUS_LABELS[u.status] ?? u.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-gray-500 text-xs">
                  {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("th-TH") : "—"}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <button onClick={() => openEdit(u)} className="text-gray-400 hover:text-white p-1 rounded transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {u.id !== currentUserId && (
                      <button onClick={() => toggleStatus(u)} className={`p-1 rounded transition-colors ${u.status === "ACTIVE" ? "text-gray-400 hover:text-red-400" : "text-gray-500 hover:text-green-400"}`}>
                        {u.status === "ACTIVE" ? <Ban className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {initialUsers.length === 0 && (
          <div className="text-center py-12 text-gray-500">ยังไม่มีผู้ใช้งาน</div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
              <h3 className="font-semibold text-white">{editUser ? "แก้ไข User" : "เพิ่ม User"}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm rounded-lg px-4 py-2">{error}</div>}

              {[
                { label: "ชื่อ", name: "name", type: "text", required: true, placeholder: "ชื่อ-นามสกุล" },
                { label: "Email", name: "email", type: "email", required: true, placeholder: "user@company.com" },
                { label: "Username", name: "username", type: "text", required: !editUser, placeholder: "lowercase_only", disabled: !!editUser },
                { label: editUser ? "รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)" : "รหัสผ่าน", name: "password", type: "password", required: !editUser, placeholder: "อย่างน้อย 8 ตัวอักษร" },
              ].map((f) => (
                <div key={f.name}>
                  <label className="block text-xs font-medium text-gray-400 mb-1">{f.label}</label>
                  <input
                    type={f.type}
                    required={f.required}
                    disabled={f.disabled}
                    placeholder={f.placeholder}
                    value={form[f.name as keyof typeof form]}
                    onChange={(e) => setForm((p) => ({ ...p, [f.name]: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40"
                  />
                </div>
              ))}

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Role</label>
                <select
                  value={form.roleId}
                  onChange={(e) => setForm((p) => ({ ...p, roleId: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{ROLE_LABELS[r.roleName] ?? r.roleName}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg py-2 text-sm transition-colors">
                  ยกเลิก
                </button>
                <button type="submit" disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg py-2 text-sm transition-colors">
                  {loading ? "กำลังบันทึก..." : "บันทึก"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
