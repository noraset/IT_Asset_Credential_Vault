"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

const ENV_OPTIONS = [
  { value: "", label: "ทุก Environment" },
  { value: "DEV", label: "DEV" },
  { value: "SIT", label: "SIT" },
  { value: "UAT", label: "UAT" },
  { value: "PRE_PROD", label: "Pre-Prod" },
  { value: "PROD", label: "PROD" },
];
const STATUS_OPTIONS = [
  { value: "", label: "ทุกสถานะ" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "DEPRECATED", label: "Deprecated" },
];

export default function InfraFilter({
  currentEnv, currentStatus, currentSearch,
}: {
  currentEnv?: string; currentStatus?: string; currentSearch?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(currentSearch ?? "");

  function push(params: Record<string, string>) {
    const sp = new URLSearchParams();
    if (params.env)    sp.set("env", params.env);
    if (params.status) sp.set("status", params.status);
    if (params.search) sp.set("search", params.search);
    router.push(`${pathname}?${sp.toString()}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    push({ env: currentEnv ?? "", status: currentStatus ?? "", search });
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-3 flex-wrap">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหา Domain, IP, Server, ชื่อระบบ..."
          className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg pl-9 pr-4 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-600"
        />
      </div>
      <select value={currentEnv ?? ""} onChange={(e) => push({ env: e.target.value, status: currentStatus ?? "", search })}
        className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        {ENV_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <select value={currentStatus ?? ""} onChange={(e) => push({ env: currentEnv ?? "", status: e.target.value, search })}
        className="bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <button type="submit"
        className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
        ค้นหา
      </button>
    </form>
  );
}
