import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const createSchema = z.object({
  environmentName: z.enum(["DEV", "SIT", "UAT", "PRE_PROD", "PROD"]),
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
    orderBy: [{ environmentName: "asc" }, { createdAt: "asc" }],
  });
  const seen = new Set<string>();
  const uniqueEnvironments = environments.filter((environment) => {
    if (seen.has(environment.environmentName)) return false;
    seen.add(environment.environmentName);
    return true;
  });
  return NextResponse.json(uniqueEnvironments);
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

  const duplicate = await prisma.environment.findFirst({
    where: {
      systemId,
      environmentName: parsed.data.environmentName,
    },
    select: { id: true },
  });
  if (duplicate) {
    return NextResponse.json({ error: "Environment นี้มีอยู่แล้วในระบบนี้" }, { status: 409 });
  }

  const data = {
    ...parsed.data,
    systemId,
    createdBy: session.user.id,
    updatedBy: session.user.id,
  };

  const env = await prisma.environment.create({ data });

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action: "CREATE_ENVIRONMENT", targetType: "ENVIRONMENT",
    targetId: env.id, systemId, environmentId: env.id,
    afterData: env, ipAddress: ip(req),
  });

  revalidatePath(`/systems/${systemId}`);

  return NextResponse.json(env, { status: 201 });
}
