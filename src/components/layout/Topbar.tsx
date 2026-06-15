"use client";

import { signOut } from "next-auth/react";
import { LogOut, User, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import type { Session } from "next-auth";
import { ROLE_LABELS } from "@/lib/permissions";

export default function Topbar({ session, title }: { session: Session; title?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    if (trimmed.length >= 2) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  }

  return (
    <header className="h-14 bg-gray-900 border-b border-gray-800 flex items-center gap-4 px-6 flex-shrink-0">
      <h1 className="text-sm font-semibold text-white whitespace-nowrap">{title || "Dashboard"}</h1>

      {/* Global search */}
      <form onSubmit={handleSearch} className="flex-1 max-w-xs">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ค้นหาทั่วระบบ… (⌘K)"
            className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg pl-8 pr-3 py-1.5 text-xs
                       focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-gray-600"
          />
        </div>
      </form>

      <div className="flex items-center gap-3 ml-auto">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <User className="w-4 h-4" />
          <span>{session.user.name}</span>
          <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full border border-gray-700">
            {ROLE_LABELS[session.user.role] ?? session.user.role}
          </span>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-400 transition-colors px-2 py-1 rounded"
        >
          <LogOut className="w-3.5 h-3.5" />
          ออกจากระบบ
        </button>
      </div>
    </header>
  );
}
