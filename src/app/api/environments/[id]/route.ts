import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const updateSchema = z.object({
  webUrl:         z.string().url().optional().or(z.literal("")),
  apiUrl:         z.string().url().optional().or(z.literal("")),
  adminUrl:       z.string().url().optional().or(z.literal("")),
  healthCheckUrl: z.string().url().optional().or(z.literal("")),
  domain:         z.string().optional(),
  publicIp:       z.string().optional(),
  localIp:        z.string().optional(),
  serverName:     z.string().optional(),
  serverType:     z.enum(["WEB_SERVER","APP_SERVER","API_SERVER","DB_SERVER","FILE_SERVER","REDIS","QUEUE","BATCH_JOB","SFTP"]).optional().or(z.literal("")),
  port:           z.string().optional(),
  databaseName:   z.string().optional(),
  sftpPath:       z.string().optional(),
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

  const { serverType, ...rest } = parsed.data;
  const updateData = {
    ...rest,
    updatedBy: session.user.id,
    ...(serverType !== undefined ? { serverType: serverType || null } : {}),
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

  await prisma.environment.update({
    where: { id },
    data: { deletedAt: new Date(), updatedBy: session.user.id },
  });

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action: "DISABLE_ENVIRONMENT", targetType: "ENVIRONMENT",
    targetId: id, systemId: env.systemId, environmentId: id,
  });

  return NextResponse.json({ success: true });
}
