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
  if (!hasPermission(session.user.permissions, PERMISSIONS.EXPORT_CREDENTIAL)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const credentials = await prisma.credential.findMany({
    where: { deletedAt: null },
    orderBy: [{ system: { systemName: "asc" } }, { credentialName: "asc" }],
    select: {
      credentialType: true, credentialName: true, username: true,
      role: true, purpose: true, owner: true,
      expireDate: true, status: true, remark: true,
      createdAt: true, updatedAt: true,
      system:      { select: { systemCode: true, systemName: true } },
      environment: { select: { environmentName: true } },
    },
  });

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: "EXPORT_DATA",
    targetType: "CREDENTIAL",
    afterData: { count: credentials.length, exportedAt: new Date().toISOString() },
  });

  const header = row([
    "SystemCode", "SystemName", "Environment",
    "CredentialType", "CredentialName", "Username",
    "Role", "Purpose", "Owner",
    "ExpireDate", "Status", "Remark",
    "CreatedAt", "UpdatedAt",
  ]);

  const lines = [
    header,
    ...credentials.map((c) =>
      row([
        c.system.systemCode, c.system.systemName, c.environment.environmentName,
        c.credentialType, c.credentialName, c.username,
        c.role, c.purpose, c.owner,
        c.expireDate ? c.expireDate.toISOString().slice(0, 10) : "",
        c.status, c.remark,
        c.createdAt.toISOString(), c.updatedAt.toISOString(),
      ])
    ),
  ];

  const csv = lines.join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="credentials_${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
