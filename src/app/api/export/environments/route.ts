import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { csvRow } from "@/lib/csv";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.EXPORT_SYSTEM)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const environments = await prisma.environment.findMany({
    where: { deletedAt: null },
    orderBy: [{ system: { systemName: "asc" } }, { environmentName: "asc" }],
    select: {
      environmentName: true, status: true, remark: true,
      createdAt: true, updatedAt: true,
      system: { select: { systemCode: true, systemName: true } },
      components: {
        where: { deletedAt: null },
        orderBy: { componentName: "asc" },
        select: {
          componentName: true, componentType: true, url: true, domain: true,
          publicIp: true, localIp: true, serverName: true, serverType: true,
          port: true, status: true, remark: true,
        },
      },
    },
  });

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: "EXPORT_DATA",
    targetType: "ENVIRONMENT",
    afterData: { count: environments.length, exportedAt: new Date().toISOString() },
  });

  const header = csvRow([
    "SystemCode", "SystemName", "Environment",
    "ComponentName", "ComponentType", "URL",
    "Domain", "PublicIP", "LocalIP",
    "ServerName", "ServerType", "Port",
    "EnvironmentStatus", "ComponentStatus", "EnvironmentRemark", "ComponentRemark",
    "CreatedAt", "UpdatedAt",
  ]);

  const lines = [
    header,
    ...environments.flatMap((e) => {
      const rows = e.components.length > 0 ? e.components : [null];
      return rows.map((component) =>
        csvRow([
          e.system.systemCode, e.system.systemName, e.environmentName,
          component?.componentName, component?.componentType, component?.url,
          component?.domain, component?.publicIp, component?.localIp,
          component?.serverName, component?.serverType, component?.port,
          e.status, component?.status, e.remark, component?.remark,
          e.createdAt.toISOString(), e.updatedAt.toISOString(),
        ])
      );
    }),
  ];

  const csv = lines.join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="environments_${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
