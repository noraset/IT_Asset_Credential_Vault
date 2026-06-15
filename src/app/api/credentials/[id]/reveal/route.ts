import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { decrypt } from "@/lib/encryption";
import { checkRateLimit } from "@/lib/rate-limit";

// 10 reveals per user per 15 minutes
const REVEAL_LIMIT    = 10;
const REVEAL_WINDOW   = 15 * 60 * 1000;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Rate-limit per user (not per IP to avoid shared-NAT false positives)
  const rl = checkRateLimit(`reveal:${session.user.id}`, REVEAL_LIMIT, REVEAL_WINDOW);
  if (!rl.allowed) {
    const retryAfterSec = Math.ceil(rl.retryAfterMs / 1000);
    return NextResponse.json(
      { error: `คำขอมากเกินไป กรุณารอ ${retryAfterSec} วินาที` },
      { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
    );
  }
  if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_REVEAL)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const credential = await prisma.credential.findFirst({
    where: { id, deletedAt: null },
    include: { environment: { select: { environmentName: true } } },
  });

  if (!credential) return NextResponse.json({ error: "ไม่พบข้อมูล" }, { status: 404 });

  // PROD credentials require elevated permission
  if (credential.environment.environmentName === "PROD") {
    if (!hasPermission(session.user.permissions, PERMISSIONS.CREDENTIAL_REVEAL_PROD)) {
      return NextResponse.json(
        { error: "ไม่มีสิทธิ์ดู Password ของ PROD Environment" },
        { status: 403 }
      );
    }
  }

  const password = decrypt(credential.encryptedPassword);

  const ipAddress =
    req.headers.get("x-forwarded-for")?.split(",")[0] ??
    req.headers.get("x-real-ip") ??
    undefined;

  await writeAuditLog({
    userId: session.user.id,
    username: session.user.username,
    action: "REVEAL_PASSWORD",
    targetType: "CREDENTIAL",
    targetId: id,
    systemId: credential.systemId,
    environmentId: credential.environmentId,
    componentId: credential.componentId ?? undefined,
    credentialId: id,
    afterData: {
      credentialName: credential.credentialName,
      environment: credential.environment.environmentName,
    },
    ipAddress,
  });

  return NextResponse.json({ password });
}
