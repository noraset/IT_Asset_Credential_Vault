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

const createSchema = z.object({
  componentName: z.string().min(1),
  componentType: z.enum(componentTypes),
  url: z.string().url().optional().or(z.literal("")),
  domain: z.string().optional(),
  publicIp: z.string().optional(),
  localIp: z.string().optional(),
  port: z.string().optional(),
  serverName: z.string().optional(),
  serverType: z.enum(serverTypes).optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE", "DEPRECATED"]).default("ACTIVE"),
  remark: z.string().optional(),
});

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? undefined;
}

function clean(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: environmentId } = await params;
  const components = await prisma.component.findMany({
    where: { environmentId, deletedAt: null },
    orderBy: [{ componentName: "asc" }],
  });

  return NextResponse.json(components);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_EDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: environmentId } = await params;
  const environment = await prisma.environment.findFirst({
    where: { id: environmentId, deletedAt: null },
    select: { id: true, systemId: true },
  });
  if (!environment) return NextResponse.json({ error: "ไม่พบ Environment" }, { status: 404 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const domain = clean(parsed.data.domain);
  if (domain) {
    const duplicate = await prisma.component.findFirst({
      where: { environmentId, domain },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({ error: "Domain นี้มีอยู่แล้วใน Environment นี้" }, { status: 409 });
    }
  }

  const component = await prisma.component.create({
    data: {
      systemId: environment.systemId,
      environmentId,
      componentName: parsed.data.componentName.trim(),
      componentType: parsed.data.componentType,
      url: clean(parsed.data.url),
      domain,
      publicIp: clean(parsed.data.publicIp),
      localIp: clean(parsed.data.localIp),
      port: clean(parsed.data.port),
      serverName: clean(parsed.data.serverName),
      serverType: parsed.data.serverType || null,
      status: parsed.data.status,
      remark: clean(parsed.data.remark),
      createdBy: session.user.id,
      updatedBy: session.user.id,
    },
  });

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: "CREATE_COMPONENT",
    targetType: "COMPONENT",
    targetId: component.id,
    systemId: environment.systemId,
    environmentId,
    componentId: component.id,
    afterData: component,
    ipAddress: ip(req),
  });

  revalidatePath(`/systems/${environment.systemId}`);

  return NextResponse.json(component, { status: 201 });
}
