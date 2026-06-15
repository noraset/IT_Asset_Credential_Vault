import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import SystemForm from "@/components/systems/SystemForm";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default async function NewSystemPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_CREATE)) redirect("/systems");

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/systems" className="hover:text-gray-300 transition-colors">ระบบ</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-300">เพิ่มระบบใหม่</span>
      </nav>

      <div>
        <h2 className="text-xl font-bold text-white">เพิ่มระบบใหม่</h2>
        <p className="text-sm text-gray-400 mt-0.5">กรอกข้อมูลระบบที่ต้องการเพิ่มเข้าสู่ Vault</p>
      </div>

      <SystemForm mode="create" />
    </div>
  );
}
