import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ROLE_LABELS } from "@/lib/permissions";
import { UserCircle } from "lucide-react";
import ProfileClient from "./ProfileClient";

export const metadata = { title: "Profile — IT Asset Vault" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true, name: true, email: true, username: true,
      status: true, createdAt: true, updatedAt: true,
      role: { select: { roleName: true } },
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-500/10 rounded-lg">
          <UserCircle className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">โปรไฟล์ของฉัน</h2>
          <p className="text-xs text-gray-500">ข้อมูลบัญชีและการตั้งค่าความปลอดภัย</p>
        </div>
      </div>

      {/* User Info Card */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-300">ข้อมูลบัญชี</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">ชื่อ-นามสกุล</p>
            <p className="text-sm text-white">{user.name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Username</p>
            <p className="text-sm text-white font-mono">{user.username}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Email</p>
            <p className="text-sm text-white">{user.email || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Role</p>
            <p className="text-sm text-white">{ROLE_LABELS[user.role.roleName] ?? user.role.roleName}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">สถานะ</p>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${
              user.status === "ACTIVE"
                ? "bg-green-500/10 text-green-400 border-green-500/30"
                : "bg-gray-700/50 text-gray-400 border-gray-600"
            }`}>
              {user.status}
            </span>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">สร้างบัญชีเมื่อ</p>
            <p className="text-sm text-gray-400">
              {user.createdAt.toLocaleDateString("th-TH", { dateStyle: "long" })}
            </p>
          </div>
        </div>
      </div>

      {/* Change Password */}
      <ProfileClient />
    </div>
  );
}
