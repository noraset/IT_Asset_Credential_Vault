export const ENV_CONFIG = {
  DEV:      { label: "DEV",      cls: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  SIT:      { label: "SIT",      cls: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  UAT:      { label: "UAT",      cls: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  PRE_PROD: { label: "Pre-Prod", cls: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
  PROD:     { label: "PROD",     cls: "bg-red-500/20 text-red-400 border-red-500/30" },
} as const;

export type EnvType = keyof typeof ENV_CONFIG;

export default function EnvironmentBadge({ type }: { type: string }) {
  const cfg = ENV_CONFIG[type as EnvType] ?? { label: type, cls: "bg-gray-700 text-gray-400 border-gray-600" };
  return (
    <span className={`text-xs px-2.5 py-0.5 rounded border font-bold tracking-wide ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
