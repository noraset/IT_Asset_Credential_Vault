import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const createSchema = z.object({
  environmentName: z.enum(["DEV", "SIT", "UAT", "PRE_PROD", "PROD"]),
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
  status:         z.enum(["ACTIVE","INACTIVE","DEPRECATED"]).default("ACTIVE"),
  remark:         z.string().optional(),
});

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? undefined;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: systemId } = await params;
  const environments = await prisma.environment.findMany({
    where: { systemId, deletedAt: null },
    orderBy: { environmentName: "asc" },
  });
  return NextResponse.json(environments);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.ENVIRONMENT_CREATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: systemId } = await params;
  const system = await prisma.system.findFirst({ where: { id: systemId, deletedAt: null } });
  if (!system) return NextResponse.json({ error: "ไม่พบระบบ" }, { status: 404 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // Reject empty string serverType — coerce to undefined
  const { serverType, ...rest } = parsed.data;
  const data = {
    ...rest,
    systemId,
    createdBy: session.user.id,
    updatedBy: session.user.id,
    ...(serverType ? { serverType } : {}),
  };

  const env = await prisma.environment.create({ data });

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action: "CREATE_ENVIRONMENT", targetType: "ENVIRONMENT",
    targetId: env.id, systemId, environmentId: env.id,
    afterData: env, ipAddress: ip(req),
  });

  return NextResponse.json(env, { status: 201 });
}
