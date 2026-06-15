import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { encrypt } from "@/lib/encryption";
import { z } from "zod";

const updateSchema = z.object({
  credentialName: z.string().min(1).optional(),
  username:       z.string().min(1).optional(),
  password:       z.string().min(1).optional(),
  role:           z.string().optional(),
  purpose:        z.string().optional(),
  owner:          z.string().min(1).optional(),
  expireDate:     z.string().optional().nullable(),
  status:         z.enum(["ACTIVE","EXPIRED","DISABLED"]).optional(),
  remark:         z.string().optional(),
  environmentId:  z.string().optional(),
  componentId:    z.string().optional().nullable(),
});

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0] ?? undefined;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const credential = await prisma.credential.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true, credentialType: true, credentialName: true,
      username: true, role: true, purpose: true, owner: true,
      expireDate: true, status: true, remark: true,
      createdBy: true, createdAt: true, updatedBy: true, updatedAt: true,
      system:      { select: { id: true, systemName: true, systemCode: true } },
      environment: { select: { id: true, environmentName: true } },
      component: {
        select: {
          id: true, componentName: true, componentType: true,
          url: true, domain: true, publicIp: true,
        },
      },
      // encryptedPassword intentionally omitted
    },
  });

  if (!credential) return NextResponse.json({ error: "ไม่พบข้อมูล" }, { status: 404 });
  return NextResponse.json(credential);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_EDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const before = await prisma.credential.findFirst({ where: { id, deletedAt: null } });
  if (!before) return NextResponse.json({ error: "ไม่พบข้อมูล" }, { status: 404 });

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { password, expireDate, componentId, environmentId, ...rest } = parsed.data;
  const nextEnvironmentId = environmentId ?? before.environmentId;
  if (environmentId) {
    const environment = await prisma.environment.findFirst({
      where: { id: environmentId, systemId: before.systemId, deletedAt: null },
      select: { id: true },
    });
    if (!environment) {
      return NextResponse.json({ error: "Environment ไม่อยู่ภายใต้ระบบเดิม" }, { status: 400 });
    }
  }

  const normalizedComponentId = componentId === undefined ? undefined : componentId?.trim() || null;
  if (normalizedComponentId) {
    const component = await prisma.component.findFirst({
      where: {
        id: normalizedComponentId,
        systemId: before.systemId,
        environmentId: nextEnvironmentId,
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!component) {
      return NextResponse.json({ error: "Component ไม่อยู่ภายใต้ Environment ที่เลือก" }, { status: 400 });
    }
  }

  const updateData: Record<string, unknown> = {
    ...rest,
    ...(environmentId !== undefined ? { environmentId } : {}),
    ...(normalizedComponentId !== undefined ? { componentId: normalizedComponentId } : {}),
    updatedBy: session.user.id,
  };
  if (password) updateData.encryptedPassword = encrypt(password);
  if (expireDate !== undefined) {
    updateData.expireDate = expireDate ? new Date(expireDate) : null;
  }

  const credential = await prisma.credential.update({
    where: { id },
    data: updateData,
    select: { id: true, credentialName: true, status: true },
  });

  const action = parsed.data.status === "DISABLED"
    ? "DISABLE_CREDENTIAL" as const
    : "UPDATE_CREDENTIAL" as const;

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action, targetType: "CREDENTIAL", targetId: id,
    systemId: before.systemId,
    environmentId: nextEnvironmentId,
    componentId: normalizedComponentId === undefined ? before.componentId ?? undefined : normalizedComponentId ?? undefined,
    credentialId: id,
    beforeData: { ...before, encryptedPassword: "[REDACTED]" },
    afterData:  { ...credential, password: "[REDACTED]" },
    ipAddress: ip(req),
  });

  return NextResponse.json(credential);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_DISABLE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const cred = await prisma.credential.findFirst({ where: { id, deletedAt: null } });
  if (!cred) return NextResponse.json({ error: "ไม่พบข้อมูล" }, { status: 404 });

  await prisma.credential.update({
    where: { id },
    data: { deletedAt: new Date(), updatedBy: session.user.id },
  });

  await writeAuditLog({
    userId: session.user.id, username: session.user.username,
    action: "DISABLE_CREDENTIAL", targetType: "CREDENTIAL",
    targetId: id, systemId: cred.systemId, environmentId: cred.environmentId, credentialId: id,
  });

  return NextResponse.json({ success: true });
}
