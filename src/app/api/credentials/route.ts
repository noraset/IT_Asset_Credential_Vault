import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { encrypt } from "@/lib/encryption";
import { z } from "zod";

const createSchema = z.object({
  systemId:       z.string().min(1),
  environmentId:  z.string().min(1),
  componentId:    z.string().optional().nullable(),
  credentialType: z.enum(["TEST_USER","ADMIN_TEST_USER","API_KEY","CLIENT_SECRET",
                           "DATABASE_USER","SFTP_USER","SERVER_SSH_USER","PARTNER_USER","TOKEN","OTHER"]),
  credentialName: z.string().min(1),
  username:       z.string().min(1),
  password:       z.string().min(1),
  role:           z.string().optional(),
  purpose:        z.string().optional(),
  owner:          z.string().min(1),
  expireDate:     z.string().optional(),
  status:         z.enum(["ACTIVE","EXPIRED","DISABLED"]).default("ACTIVE"),
  remark:         z.string().optional(),
});

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? undefined;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const systemId  = searchParams.get("systemId") || undefined;
  const envId     = searchParams.get("environmentId") || undefined;
  const componentId = searchParams.get("componentId") || undefined;
  const type      = searchParams.get("type") || undefined;
  const status    = searchParams.get("status") || undefined;
  const search    = searchParams.get("search")?.trim() || undefined;
  const overdue   = searchParams.get("overdue") === "true";
  const page      = Math.max(1, Number(searchParams.get("page") || 1));
  const limit     = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 20)));

  const where = {
    deletedAt: null,
    ...(systemId  ? { systemId }  : {}),
    ...(envId     ? { environmentId: envId } : {}),
    ...(componentId ? { componentId } : {}),
    ...(type      ? { credentialType: type as never } : {}),
    ...(status    ? { status: status as never } : {}),
    ...(overdue   ? { expireDate: { lt: new Date() } } : {}),
    ...(search    ? {
      OR: [
        { credentialName: { contains: search, mode: "insensitive" as const } },
        { username:       { contains: search, mode: "insensitive" as const } },
        { owner:          { contains: search, mode: "insensitive" as const } },
        { purpose:        { contains: search, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const [credentials, total] = await Promise.all([
    prisma.credential.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, credentialType: true, credentialName: true,
        username: true, role: true, purpose: true, owner: true,
        expireDate: true, status: true, remark: true,
        createdAt: true, updatedAt: true,
        // encryptedPassword is intentionally omitted
        system: { select: { id: true, systemName: true, systemCode: true } },
        environment: { select: { id: true, environmentName: true } },
        component: {
          select: {
            id: true, componentName: true, componentType: true,
            url: true, domain: true, publicIp: true,
          },
        },
      },
    }),
    prisma.credential.count({ where }),
  ]);

  return NextResponse.json({ credentials, total, page, limit });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_CREATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { password, expireDate, componentId, ...rest } = parsed.data;

  const environment = await prisma.environment.findFirst({
    where: { id: rest.environmentId, systemId: rest.systemId, deletedAt: null },
    select: { id: true },
  });
  if (!environment) {
    return NextResponse.json({ error: "Environment ไม่อยู่ภายใต้ระบบที่เลือก" }, { status: 400 });
  }

  const normalizedComponentId = componentId?.trim() || null;
  if (normalizedComponentId) {
    const component = await prisma.component.findFirst({
      where: {
        id: normalizedComponentId,
        systemId: rest.systemId,
        environmentId: rest.environmentId,
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!component) {
      return NextResponse.json({ error: "Component ไม่อยู่ภายใต้ Environment ที่เลือก" }, { status: 400 });
    }
  }

  const encryptedPassword = encrypt(password);

  const credential = await prisma.credential.create({
    data: {
      ...rest,
      componentId: normalizedComponentId,
      encryptedPassword,
      expireDate: expireDate ? new Date(expireDate) : undefined,
      createdBy: session.user.id,
      updatedBy: session.user.id,
    },
    select: {
      id: true, credentialType: true, credentialName: true,
      username: true, owner: true, status: true,
    },
  });

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action: "CREATE_CREDENTIAL", targetType: "CREDENTIAL",
    targetId: credential.id, systemId: rest.systemId,
    environmentId: rest.environmentId,
    componentId: normalizedComponentId ?? undefined,
    credentialId: credential.id,
    afterData: { ...credential, password: "[REDACTED]" },
    ipAddress: ip(req),
  });

  return NextResponse.json(credential, { status: 201 });
}
