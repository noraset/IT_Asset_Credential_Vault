import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const componentTypes = [
  "FRONTEND_WEB", "API_SERVICE", "GATEWAY", "BACKOFFICE", "DEMO_WEB",
  "ADMIN_PORTAL", "MOBILE_API", "PARTNER_API", "INTERNAL_SERVICE",
  "BATCH_SERVICE", "DATABASE", "REDIS", "QUEUE", "SFTP",
  "FILE_STORAGE", "OTHER",
] as const;

const serverTypes = [
  "WEB_SERVER", "APP_SERVER", "API_SERVER", "DB_SERVER", "FILE_SERVER",
  "REDIS", "QUEUE", "BATCH_JOB", "SFTP",
] as const;

const updateSchema = z.object({
  componentName: z.string().min(1).optional(),
  componentType: z.enum(componentTypes).optional(),
  url: z.string().url().optional().or(z.literal("")),
  domain: z.string().optional(),
  publicIp: z.string().optional(),
  localIp: z.string().optional(),
  port: z.string().optional(),
  serverName: z.string().optional(),
  serverType: z.enum(serverTypes).optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE", "DEPRECATED"]).optional(),
  remark: z.string().optional(),
});

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? undefined;
}

function clean(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_EDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const before = await prisma.component.findFirst({ where: { id, deletedAt: null } });
  if (!before) return NextResponse.json({ error: "ไม่พบ Component" }, { status: 404 });

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const domain = parsed.data.domain === undefined ? undefined : clean(parsed.data.domain);
  if (domain) {
    const duplicate = await prisma.component.findFirst({
      where: { environmentId: before.environmentId, domain, NOT: { id } },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({ error: "Domain นี้มีอยู่แล้วใน Environment นี้" }, { status: 409 });
    }
  }

  const updateData = {
    ...(parsed.data.componentName !== undefined ? { componentName: parsed.data.componentName.trim() } : {}),
    ...(parsed.data.componentType !== undefined ? { componentType: parsed.data.componentType } : {}),
    ...(parsed.data.url !== undefined ? { url: clean(parsed.data.url) } : {}),
    ...(parsed.data.domain !== undefined ? { domain } : {}),
    ...(parsed.data.publicIp !== undefined ? { publicIp: clean(parsed.data.publicIp) } : {}),
    ...(parsed.data.localIp !== undefined ? { localIp: clean(parsed.data.localIp) } : {}),
    ...(parsed.data.port !== undefined ? { port: clean(parsed.data.port) } : {}),
    ...(parsed.data.serverName !== undefined ? { serverName: clean(parsed.data.serverName) } : {}),
    ...(parsed.data.serverType !== undefined ? { serverType: parsed.data.serverType || null } : {}),
    ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    ...(parsed.data.remark !== undefined ? { remark: clean(parsed.data.remark) } : {}),
    updatedBy: session.user.id,
  };

  const component = await prisma.component.update({ where: { id }, data: updateData });

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: component.status === "ACTIVE" ? "UPDATE_COMPONENT" : "DISABLE_COMPONENT",
    targetType: "COMPONENT",
    targetId: id,
    systemId: component.systemId,
    environmentId: component.environmentId,
    componentId: id,
    beforeData: before,
    afterData: component,
    ipAddress: ip(req),
  });

  revalidatePath(`/systems/${component.systemId}`);

  return NextResponse.json(component);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_EDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const before = await prisma.component.findFirst({ where: { id, deletedAt: null } });
  if (!before) return NextResponse.json({ error: "ไม่พบ Component" }, { status: 404 });

  const component = await prisma.component.update({
    where: { id },
    data: { status: "INACTIVE", deletedAt: new Date(), updatedBy: session.user.id },
  });

  await prisma.credential.updateMany({
    where: { componentId: id, deletedAt: null },
    data: { componentId: null, updatedBy: session.user.id },
  });

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: "DISABLE_COMPONENT",
    targetType: "COMPONENT",
    targetId: id,
    systemId: component.systemId,
    environmentId: component.environmentId,
    componentId: id,
    beforeData: before,
    afterData: component,
  });

  revalidatePath(`/systems/${component.systemId}`);

  return NextResponse.json({ success: true });
}
