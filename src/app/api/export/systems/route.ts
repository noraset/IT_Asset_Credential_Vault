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

  const systems = await prisma.system.findMany({
    where: { deletedAt: null },
    orderBy: { systemName: "asc" },
    select: {
      systemCode: true, systemName: true, description: true,
      businessOwner: true, techOwner: true, supportTeam: true,
      repositoryLink: true, clickupLink: true, documentLink: true,
      status: true, remark: true, createdAt: true, updatedAt: true,
      _count: { select: { environments: true, credentials: true } },
    },
  });

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: "EXPORT_DATA",
    targetType: "SYSTEM",
    afterData: { count: systems.length, exportedAt: new Date().toISOString() },
  });

  const header = row([
    "SystemCode", "SystemName", "Description",
    "BusinessOwner", "TechOwner", "SupportTeam",
    "RepositoryLink", "ClickUpLink", "DocumentLink",
    "Status", "Environments", "Credentials", "Remark",
    "CreatedAt", "UpdatedAt",
  ]);

  const lines = [
    header,
    ...systems.map((s) =>
      row([
        s.systemCode, s.systemName, s.description,
        s.businessOwner, s.techOwner, s.supportTeam,
        s.repositoryLink, s.clickupLink, s.documentLink,
        s.status, s._count.environments, s._count.credentials,
        s.remark,
        s.createdAt.toISOString(), s.updatedAt.toISOString(),
      ])
    ),
  ];

  const csv = lines.join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="systems_${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
