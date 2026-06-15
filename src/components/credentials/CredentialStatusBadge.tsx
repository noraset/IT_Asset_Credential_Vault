const CONFIG = {
  ACTIVE:   { label: "Active",   cls: "bg-green-500/20 text-green-400 border-green-500/30" },
  EXPIRED:  { label: "Expired",  cls: "bg-red-500/20 text-red-400 border-red-500/30" },
  DISABLED: { label: "Disabled", cls: "bg-gray-700 text-gray-400 border-gray-600" },
} as const;

export default function CredentialStatusBadge({ status }: { status: string }) {
  const cfg = CONFIG[status as keyof typeof CONFIG] ?? { label: status, cls: "bg-gray-700 text-gray-400 border-gray-600" };
  return (
    <span className={`text-xs px-2 py-0.5 rounded border font-medium ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
