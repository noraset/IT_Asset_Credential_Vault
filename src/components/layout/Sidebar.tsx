"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, ChevronRight } from "lucide-react";
import { hasPermission } from "@/lib/permissions";
import { NAV_ITEMS } from "@/config/nav";
import type { Session } from "next-auth";

export default function Sidebar({ session }: { session: Session }) {
  const pathname = usePathname();
  const permissions = session.user.permissions;

  const visible = NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(permissions, item.permission as never)
  );

  return (
    <aside className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col h-full">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-800">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
          <ShieldCheck className="w-4 h-4 text-white" />
        </div>
        <span className="text-sm font-semibold text-white leading-tight">IT Asset &amp;<br />Credential Vault</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {visible.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors group
                ${active
                  ? "bg-blue-600 text-white"
                  : "text-gray-400 hover:text-white hover:bg-gray-800"
                }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{item.label}</span>
              {active && <ChevronRight className="w-3 h-3 opacity-70" />}
            </Link>
          );
        })}
      </nav>

      {/* User info / Profile link */}
      <div className="px-3 py-3 border-t border-gray-800">
        <Link href="/profile"
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors group w-full ${
            pathname === "/profile"
              ? "bg-blue-600 text-white"
              : "text-gray-500 hover:text-white hover:bg-gray-800"
          }`}>
          <div className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0 text-xs text-gray-300 font-medium group-hover:bg-gray-600 transition-colors">
            {session.user.name?.[0]?.toUpperCase() ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="truncate font-medium">{session.user.name}</div>
            <div className="text-gray-600 truncate group-hover:text-gray-500 transition-colors">{session.user.role}</div>
          </div>
        </Link>
      </div>
    </aside>
  );
}
