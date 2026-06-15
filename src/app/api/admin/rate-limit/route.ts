import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { clearRateLimit, clearAllRateLimits } from "@/lib/rate-limit";

// DELETE /api/admin/rate-limit?userId=xxx  — ปลด lock ของ user คนเดียว
// DELETE /api/admin/rate-limit             — ปลด lock ทุกคน
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.user.permissions, PERMISSIONS.USER_MANAGE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const userId = req.nextUrl.searchParams.get("userId");
  if (userId) {
    clearRateLimit(`reveal:${userId}`);
    return NextResponse.json({ success: true, message: `Cleared rate limit for user ${userId}` });
  }

  clearAllRateLimits();
  return NextResponse.json({ success: true, message: "Cleared all rate limits" });
}
