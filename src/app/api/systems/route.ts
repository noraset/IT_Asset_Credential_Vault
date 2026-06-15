import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const createSchema = z.object({
  systemName: z.string().min(1),
  systemCode: z.string().min(1).regex(/^[A-Z0-9_-]+$/, "ใช้ตัวพิมพ์ใหญ่ ตัวเลข _ - เท่านั้น"),
  description: z.string().optional(),
  businessOwner: z.string().optional(),
  techOwner: z.string().optional(),
  supportTeam: z.string().optional(),
  repositoryLink: z.string().url().optional().or(z.literal("")),
  clickupLink: z.string().url().optional().or(z.literal("")),
  documentLink: z.string().url().optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE", "DEPRECATED"]).default("ACTIVE"),
  remark: z.string().optional(),
});

function ipFromRequest(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? undefined;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const search        = searchParams.get("search")?.trim() || undefined;
  const status        = searchParams.get("status") || undefined;
  const updatedWithin = Number(searchParams.get("updatedWithin") || 0);
  const page          = Math.max(1, Number(searchParams.get("page") || 1));
  const limit         = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 20)));
  const skip          = (page - 1) * limit;

  const where = {
    deletedAt: null,
    ...(status        ? { status: status as "ACTIVE" | "INACTIVE" | "DEPRECATED" } : {}),
    ...(updatedWithin > 0 ? {
      updatedAt: { gte: new Date(Date.now() - updatedWithin * 24 * 60 * 60 * 1000) },
    } : {}),
    ...(search
      ? {
          OR: [
            { systemName: { contains: search, mode: "insensitive" as const } },
            { systemCode: { contains: search, mode: "insensitive" as const } },
            { businessOwner: { contains: search, mode: "insensitive" as const } },
            { techOwner: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [systems, total] = await Promise.all([
    prisma.system.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip,
      take: limit,
      select: {
        id: true, systemName: true, systemCode: true,
        businessOwner: true, techOwner: true, status: true,
        description: true, createdAt: true, updatedAt: true,
        _count: { select: { environments: true, credentials: true } },
      },
    }),
    prisma.system.count({ where }),
  ]);

  return NextResponse.json({ systems, total, page, limit });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_CREATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await prisma.system.findUnique({ where: { systemCode: parsed.data.systemCode } });
  if (existing) {
    return NextResponse.json({ error: "System Code นี้มีอยู่แล้ว" }, { status: 409 });
  }

  const system = await prisma.system.create({
    data: { ...parsed.data, createdBy: session.user.name ?? session.user.username, updatedBy: session.user.name ?? session.user.username },
  });

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action: "CREATE_SYSTEM", targetType: "SYSTEM", targetId: system.id,
    systemId: system.id, afterData: system, ipAddress: ipFromRequest(req),
  });

  return NextResponse.json(system, { status: 201 });
}
