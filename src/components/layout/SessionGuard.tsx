"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, X, RefreshCw } from "lucide-react";

interface Props {
  expires: string; // ISO datetime from session
}

const WARN_BEFORE_MS = 5 * 60 * 1000; // show warning 5 min before expiry

export default function SessionGuard({ expires }: Props) {
  const router = useRouter();
  const [remaining, setRemaining] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const calcRemaining = useCallback(() => {
    const diff = new Date(expires).getTime() - Date.now();
    return diff;
  }, [expires]);

  // Reset dismissed when a fresh expires prop arrives (user navigated = session extended)
  useEffect(() => { setDismissed(false); }, [expires]);

  useEffect(() => {
    const tick = () => {
      const diff = calcRemaining();
      setRemaining(diff);
      if (diff <= 0) {
        router.push("/login?reason=timeout");
      }
    };

    tick();
    const id = setInterval(tick, 15_000); // check every 15 s
    return () => clearInterval(id);
  }, [calcRemaining, router]);

  const showWarning =
    !dismissed &&
    remaining !== null &&
    remaining > 0 &&
    remaining < WARN_BEFORE_MS;

  if (!showWarning) return null;

  const minutes = Math.ceil(remaining / 60_000);

  async function extendSession() {
    // Hitting any authenticated API route will refresh the JWT
    await fetch("/api/auth/session");
    setDismissed(true);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm w-full">
      <div className="bg-amber-900/90 border border-amber-500/50 rounded-xl px-4 py-3 shadow-xl backdrop-blur-sm">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-amber-200">Session ใกล้หมดอายุ</p>
            <p className="text-xs text-amber-400 mt-0.5">
              Session จะหมดอายุในอีก {minutes} นาที กรุณาบันทึกงานและล็อกอินใหม่
            </p>
            <button
              onClick={extendSession}
              className="mt-2 flex items-center gap-1.5 text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 px-3 py-1.5 rounded-lg transition-colors"
            >
              <RefreshCw className="w-3 h-3" /> ต่ออายุ Session
            </button>
          </div>
          <button
            onClick={() => setDismissed(true)}
            className="text-amber-500 hover:text-amber-300 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
