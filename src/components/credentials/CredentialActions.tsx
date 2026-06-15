"use client";

import { useState, useCallback } from "react";
import { Eye, EyeOff, Copy, Check, Loader2, X } from "lucide-react";

interface Props {
  credentialId: string;
  username: string;
  canReveal: boolean;
  canCopy: boolean;
  isProd: boolean;
  canRevealProd: boolean;
}

const REVEAL_TTL = 30_000; // 30 s

export default function CredentialActions({
  credentialId, username, canReveal, canCopy, isProd, canRevealProd,
}: Props) {
  const [password, setPassword]       = useState<string | null>(null);
  const [revealing, setRevealing]     = useState(false);
  const [revealError, setRevealError] = useState("");
  const [copiedUser, setCopiedUser]   = useState(false);
  const [copiedPass, setCopiedPass]   = useState(false);

  const handleReveal = useCallback(async () => {
    if (password) { setPassword(null); return; }
    if (isProd && !canRevealProd) {
      setRevealError("ไม่มีสิทธิ์ดู Password ของ PROD");
      return;
    }
    setRevealing(true);
    setRevealError("");
    try {
      const res = await fetch(`/api/credentials/${credentialId}/reveal`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { setRevealError(data.error || "เกิดข้อผิดพลาด"); return; }
      setPassword(data.password);
      setTimeout(() => setPassword(null), REVEAL_TTL);
    } finally {
      setRevealing(false);
    }
  }, [credentialId, password, isProd, canRevealProd]);

  async function copyText(text: string, field: "username" | "password", setter: (v: boolean) => void) {
    await navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
    fetch(`/api/credentials/${credentialId}/copy-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ field }),
    });
  }

  const revealAllowed = canReveal && (!isProd || canRevealProd);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Username copy */}
      {canCopy && (
        <button
          onClick={() => copyText(username, "username", setCopiedUser)}
          title="Copy Username"
          className="flex items-center gap-1 text-xs bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors"
        >
          {copiedUser ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
          User
        </button>
      )}

      {/* Password reveal */}
      {canReveal && (
        <button
          onClick={handleReveal}
          disabled={revealing || (isProd && !canRevealProd)}
          title={isProd && !canRevealProd ? "ต้องการสิทธิ์ PROD" : password ? "ซ่อน Password" : "แสดง Password"}
          className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-40
            ${password
              ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
              : isProd && !canRevealProd
              ? "bg-gray-800 text-gray-600 cursor-not-allowed"
              : "bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white"
            }`}
        >
          {revealing
            ? <Loader2 className="w-3 h-3 animate-spin" />
            : password
            ? <EyeOff className="w-3 h-3" />
            : <Eye className="w-3 h-3" />
          }
          {password ? "ซ่อน" : "Reveal"}
        </button>
      )}

      {/* Password copy (only when revealed) */}
      {password && canCopy && (
        <button
          onClick={() => copyText(password, "password", setCopiedPass)}
          title="Copy Password"
          className="flex items-center gap-1 text-xs bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors"
        >
          {copiedPass ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
          Pass
        </button>
      )}

      {/* Revealed password display */}
      {password && (
        <div className="relative mt-1 basis-full">
          <input
            readOnly
            value={password}
            onFocus={(e) => e.currentTarget.select()}
            className="block min-w-[220px] w-full text-xs bg-amber-900/20 border border-amber-500/40 text-amber-300 px-3 py-1.5 rounded-lg font-mono pr-7 focus:outline-none focus:border-amber-400"
          />
          <button
            onClick={() => setPassword(null)}
            title="ซ่อน"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-amber-500/60 hover:text-amber-300 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {revealError && (
        <span className="text-xs text-red-400">{revealError}</span>
      )}
    </div>
  );
}
