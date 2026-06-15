import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import SystemList from "./SystemList";

export default async function SystemsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_VIEW)) redirect("/dashboard");

  return <SystemList permissions={session.user.permissions} />;
}
