const CONFIG = {
  ACTIVE:     { label: "Active",      cls: "bg-green-500/20 text-green-400 border-green-500/30" },
  INACTIVE:   { label: "Inactive",    cls: "bg-gray-700 text-gray-400 border-gray-600" },
  DEPRECATED: { label: "Deprecated",  cls: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
} as const;

export default function StatusBadge({ status }: { status: string }) {
  const cfg = CONFIG[status as keyof typeof CONFIG] ?? { label: status, cls: "bg-gray-700 text-gray-400 border-gray-600" };
  return (
    <span className={`text-xs px-2 py-0.5 rounded border font-medium ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
