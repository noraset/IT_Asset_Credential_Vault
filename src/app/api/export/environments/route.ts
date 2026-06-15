import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";

function escapeCsv(val: unknown): string {
  if (val === null || val === undefined) return "";
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function row(cols: unknown[]): string {
  return cols.map(escapeCsv).join(",");
}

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
      environmentName: true, webUrl: true, apiUrl: true, adminUrl: true,
      domain: true, publicIp: true, localIp: true, serverName: true,
      serverType: true, port: true, databaseName: true, sftpPath: true,
      healthCheckUrl: true, status: true, remark: true,
      createdAt: true, updatedAt: true,
      system: { select: { systemCode: true, systemName: true } },
    },
  });

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: "EXPORT_DATA",
    targetType: "ENVIRONMENT",
    afterData: { count: environments.length, exportedAt: new Date().toISOString() },
  });

  const header = row([
    "SystemCode", "SystemName", "Environment",
    "WebURL", "APIURL", "AdminURL",
    "Domain", "PublicIP", "LocalIP",
    "ServerName", "ServerType", "Port",
    "DatabaseName", "SFTPPath", "HealthCheckURL",
    "Status", "Remark", "CreatedAt", "UpdatedAt",
  ]);

  const lines = [
    header,
    ...environments.map((e) =>
      row([
        e.system.systemCode, e.system.systemName, e.environmentName,
        e.webUrl, e.apiUrl, e.adminUrl,
        e.domain, e.publicIp, e.localIp,
        e.serverName, e.serverType, e.port,
        e.databaseName, e.sftpPath, e.healthCheckUrl,
        e.status, e.remark,
        e.createdAt.toISOString(), e.updatedAt.toISOString(),
      ])
    ),
  ];

  const csv = lines.join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="environments_${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
