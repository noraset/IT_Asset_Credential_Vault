import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const updateSchema = z.object({
  status:         z.enum(["ACTIVE","INACTIVE","DEPRECATED"]).optional(),
  remark:         z.string().optional(),
});

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? undefined;
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_EDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const before = await prisma.environment.findFirst({ where: { id, deletedAt: null } });
  if (!before) return NextResponse.json({ error: "ไม่พบ Environment" }, { status: 404 });

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const updateData = {
    ...parsed.data,
    updatedBy: session.user.id,
  };

  const env = await prisma.environment.update({ where: { id }, data: updateData });

  const action = parsed.data.status === "INACTIVE" || parsed.data.status === "DEPRECATED"
    ? "DISABLE_ENVIRONMENT" as const
    : "UPDATE_ENVIRONMENT" as const;

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action, targetType: "ENVIRONMENT", targetId: id,
    systemId: env.systemId, environmentId: id,
    beforeData: before, afterData: env, ipAddress: ip(req),
  });

  revalidatePath(`/systems/${env.systemId}`);

  return NextResponse.json(env);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_DISABLE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const env = await prisma.environment.findFirst({ where: { id, deletedAt: null } });
  if (!env) return NextResponse.json({ error: "ไม่พบ Environment" }, { status: 404 });

  const now = new Date();
  await prisma.$transaction([
    prisma.environment.update({
      where: { id },
      data: { deletedAt: now, updatedBy: session.user.id },
    }),
    prisma.component.updateMany({
      where: { environmentId: id, deletedAt: null },
      data: { deletedAt: now, updatedBy: session.user.id },
    }),
  ]);

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action: "DISABLE_ENVIRONMENT", targetType: "ENVIRONMENT",
    targetId: id, systemId: env.systemId, environmentId: id,
  });

  revalidatePath(`/systems/${env.systemId}`);

  return NextResponse.json({ success: true });
}
