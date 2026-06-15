import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const updateSchema = z.object({
  systemName: z.string().min(1).optional(),
  description: z.string().optional(),
  businessOwner: z.string().optional(),
  techOwner: z.string().optional(),
  supportTeam: z.string().optional(),
  repositoryLink: z.string().url().optional().or(z.literal("")),
  clickupLink: z.string().url().optional().or(z.literal("")),
  documentLink: z.string().url().optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE", "DEPRECATED"]).optional(),
  remark: z.string().optional(),
});

function ipFromRequest(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? undefined;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const system = await prisma.system.findFirst({
    where: { id, deletedAt: null },
    include: {
      environments: { where: { deletedAt: null }, orderBy: { environmentName: "asc" } },
      _count: { select: { credentials: true } },
    },
  });

  if (!system) return NextResponse.json({ error: "ไม่พบข้อมูล" }, { status: 404 });
  return NextResponse.json(system);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_EDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const before = await prisma.system.findFirst({ where: { id, deletedAt: null } });
  if (!before) return NextResponse.json({ error: "ไม่พบข้อมูล" }, { status: 404 });

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const system = await prisma.system.update({
    where: { id },
    data: { ...parsed.data, updatedBy: session.user.name ?? session.user.username },
  });

  const action = parsed.data.status === "INACTIVE" || parsed.data.status === "DEPRECATED"
    ? "DISABLE_SYSTEM" as const
    : "UPDATE_SYSTEM" as const;

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action, targetType: "SYSTEM", targetId: id, systemId: id,
    beforeData: before, afterData: system, ipAddress: ipFromRequest(req),
  });

  return NextResponse.json(system);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.SYSTEM_DELETE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const now = new Date();

  await prisma.$transaction([
    prisma.system.update({ where: { id }, data: { deletedAt: now, updatedBy: session.user.id } }),
    prisma.environment.updateMany({ where: { systemId: id, deletedAt: null }, data: { deletedAt: now } }),
    prisma.component.updateMany({ where: { systemId: id, deletedAt: null }, data: { deletedAt: now } }),
    prisma.credential.updateMany({ where: { systemId: id, deletedAt: null }, data: { deletedAt: now } }),
  ]);

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action: "DISABLE_SYSTEM", targetType: "SYSTEM", targetId: id, systemId: id,
  });

  revalidatePath("/systems");

  return NextResponse.json({ success: true });
}
