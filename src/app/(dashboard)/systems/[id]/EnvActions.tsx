"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Pencil, Ban, RotateCcw } from "lucide-react";

interface Props {
  envId: string;
  systemId: string;
  canEdit: boolean;
  canDisable: boolean;
  isActive: boolean;
}

export default function EnvActions({ envId, systemId, canEdit, canDisable, isActive }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggleStatus() {
    startTransition(async () => {
      await fetch(`/api/environments/${envId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: isActive ? "INACTIVE" : "ACTIVE" }),
      });
      router.refresh();
    });
  }

  if (!canEdit && !canDisable) return null;

  return (
    <div className="flex items-center gap-1.5">
      {canEdit && (
        <Link href={`/systems/${systemId}/environments/${envId}/edit`}
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 px-2.5 py-1.5 rounded-lg transition-colors">
          <Pencil className="w-3 h-3" /> แก้ไข
        </Link>
      )}
      {canDisable && (
        <button onClick={toggleStatus} disabled={pending}
          className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-40
            ${isActive
              ? "text-gray-400 hover:text-red-400 bg-gray-800 hover:bg-red-900/20"
              : "text-gray-400 hover:text-green-400 bg-gray-800 hover:bg-green-900/20"
            }`}>
          {isActive
            ? <><Ban className="w-3 h-3" /> ปิดใช้งาน</>
            : <><RotateCcw className="w-3 h-3" /> เปิดใช้งาน</>
          }
        </button>
      )}
    </div>
  );
}
