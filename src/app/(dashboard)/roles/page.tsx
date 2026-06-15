import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS, ROLE_LABELS } from "@/lib/permissions";
import { Check } from "lucide-react";

async function getData() {
  return prisma.role.findMany({
    include: {
      rolePermissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
    orderBy: { roleName: "asc" },
  });
}

const PERMISSION_GROUPS = [
  { label: "ระบบ (Systems)", keys: ["system.view", "system.create", "system.edit", "system.disable", "system.delete"] },
  { label: "Environment", keys: ["environment.view", "environment.create", "environment.edit", "environment.disable"] },
  { label: "Credentials", keys: ["credential.view", "credential.create", "credential.edit", "credential.disable", "credential.reveal", "credential.reveal.prod", "credential.copy"] },
  { label: "Audit", keys: ["audit.view"] },
  { label: "Users & Roles", keys: ["user.manage", "role.manage"] },
  { label: "Export", keys: ["export.system", "export.credential", "export.credential.password"] },
];

export default async function RolesPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.ROLE_MANAGE)) {
    redirect("/dashboard");
  }

  const roles = await getData();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Role &amp; Permission</h2>
        <p className="text-sm text-gray-400 mt-0.5">สิทธิ์การเข้าถึงของแต่ละ Role</p>
      </div>

      <div className="overflow-x-auto">
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden min-w-[900px]">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-400 w-52">Permission</th>
                {roles.map((r) => (
                  <th key={r.id} className="px-4 py-3 text-center text-gray-300">
                    <div className="font-semibold">{ROLE_LABELS[r.roleName] ?? r.roleName}</div>
                    <div className="text-gray-600 font-normal mt-0.5">{r._count.users} user{r._count.users !== 1 ? "s" : ""}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_GROUPS.map((group) => (
                <>
                  <tr key={`group-${group.label}`} className="bg-gray-800/40">
                    <td colSpan={roles.length + 1} className="px-5 py-2 text-gray-400 font-semibold uppercase tracking-wide text-xs">
                      {group.label}
                    </td>
                  </tr>
                  {group.keys.map((key) => (
                    <tr key={key} className="border-t border-gray-800/60 hover:bg-gray-800/30 transition-colors">
                      <td className="px-5 py-2.5 font-mono text-gray-400">{key}</td>
                      {roles.map((r) => {
                        const has = r.rolePermissions.some((rp) => rp.permission.permissionKey === key);
                        return (
                          <td key={r.id} className="px-4 py-2.5 text-center">
                            {has ? (
                              <Check className="w-4 h-4 text-green-400 mx-auto" />
                            ) : (
                              <span className="text-gray-700">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
