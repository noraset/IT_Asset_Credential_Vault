import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.AUDIT_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const username    = searchParams.get("username")?.trim()   || undefined;
  const action      = searchParams.get("action")             || undefined;
  const systemId    = searchParams.get("systemId")           || undefined;
  const envId       = searchParams.get("environmentId")      || undefined;
  const dateFrom    = searchParams.get("dateFrom")           || undefined;
  const dateTo      = searchParams.get("dateTo")             || undefined;
  const page        = Math.max(1, Number(searchParams.get("page")  || 1));
  const limit       = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 50)));

  const where = {
    ...(username  ? { username: { contains: username, mode: "insensitive" as const } } : {}),
    ...(action    ? { action: action as never } : {}),
    ...(systemId  ? { systemId }  : {}),
    ...(envId     ? { environmentId: envId } : {}),
    ...(dateFrom || dateTo ? {
      createdAt: {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo   ? { lte: new Date(new Date(dateTo).setHours(23, 59, 59, 999)) } : {}),
      },
    } : {}),
  };

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, username: true, action: true, targetType: true,
        targetId: true, ipAddress: true, reason: true,
        beforeData: true, afterData: true, createdAt: true,
        system:      { select: { id: true, systemName: true } },
        environment: { select: { id: true, environmentName: true } },
        credential:  { select: { id: true, credentialName: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return NextResponse.json({ logs, total, page, limit });
}
