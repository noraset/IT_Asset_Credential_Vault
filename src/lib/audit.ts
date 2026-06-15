import "server-only";
import { prisma } from "@/lib/prisma";
import type { AuditAction, AuditTargetType } from "@prisma/client";

interface AuditParams {
  userId?: string;
  username: string;
  action: AuditAction;
  targetType?: AuditTargetType;
  targetId?: string;
  systemId?: string;
  environmentId?: string;
  componentId?: string;
  credentialId?: string;
  ipAddress?: string;
  reason?: string;
  beforeData?: object;
  afterData?: object;
}

export async function writeAuditLog(params: AuditParams) {
  await prisma.auditLog.create({ data: params });
}
