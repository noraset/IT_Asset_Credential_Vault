import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS, ROLE_LABELS } from "@/lib/permissions";
import UserManagement from "./UserManagement";

async function getData() {
  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true, name: true, email: true, username: true,
        status: true, lastLoginAt: true, createdAt: true,
        role: { select: { id: true, roleName: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.role.findMany({ orderBy: { roleName: "asc" } }),
  ]);
  return { users, roles };
}

export default async function UsersPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.USER_MANAGE)) {
    redirect("/dashboard");
  }

  const { users, roles } = await getData();
  return <UserManagement initialUsers={users} roles={roles} currentUserId={session.user.id} />;
}
