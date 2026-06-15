import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const field = body.field === "username" ? "username" : "password";

  const credential = await prisma.credential.findFirst({
    where: { id, deletedAt: null },
    select: {
      credentialName: true, systemId: true, environmentId: true, componentId: true,
      environment: { select: { environmentName: true } },
    },
  });
  if (!credential) return NextResponse.json({ ok: false });

  const ipAddress =
    req.headers.get("x-forwarded-for")?.split(",")[0] ??
    req.headers.get("x-real-ip") ??
    undefined;

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: "COPY_PASSWORD",
    targetType: "CREDENTIAL",
    targetId: id,
    systemId: credential.systemId,
    environmentId: credential.environmentId,
    componentId: credential.componentId ?? undefined,
    credentialId: id,
    afterData: {
      credentialName: credential.credentialName,
      environment: credential.environment.environmentName,
      copiedField: field,
    },
    ipAddress,
  });

  return NextResponse.json({ ok: true });
}
