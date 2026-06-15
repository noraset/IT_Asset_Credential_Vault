"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";

interface Props {
  systemId: string;
  systemName: string;
}

export default function SystemDeleteButton({ systemId, systemName }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm(`ลบระบบ "${systemName}" ใช่หรือไม่?\n\nการดำเนินการนี้ไม่สามารถย้อนกลับได้`)) return;
    startTransition(async () => {
      await fetch(`/api/systems/${systemId}`, { method: "DELETE" });
      router.push("/systems");
      router.refresh();
    });
  }

  return (
    <button
      onClick={handleDelete}
      disabled={pending}
      className="flex items-center gap-2 bg-gray-800 hover:bg-red-900/40 text-gray-300 hover:text-red-400 border border-gray-700 hover:border-red-700/50 text-sm px-4 py-2 rounded-lg transition-colors disabled:opacity-40"
    >
      <Trash2 className="w-3.5 h-3.5" />
      {pending ? "กำลังลบ..." : "ลบระบบ"}
    </button>
  );
}
