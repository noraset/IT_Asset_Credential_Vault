const TYPE_CONFIG: Record<string, { label: string; cls: string }> = {
  TEST_USER:       { label: "Test User",       cls: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  ADMIN_TEST_USER: { label: "Admin Test",      cls: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30" },
  API_KEY:         { label: "API Key",         cls: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  CLIENT_SECRET:   { label: "Client Secret",  cls: "bg-violet-500/20 text-violet-400 border-violet-500/30" },
  DATABASE_USER:   { label: "DB User",         cls: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
  SFTP_USER:       { label: "SFTP User",       cls: "bg-teal-500/20 text-teal-400 border-teal-500/30" },
  SERVER_SSH_USER: { label: "SSH User",        cls: "bg-green-500/20 text-green-400 border-green-500/30" },
  PARTNER_USER:    { label: "Partner User",    cls: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  TOKEN:           { label: "Token",           cls: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
  OTHER:           { label: "Other",           cls: "bg-gray-700 text-gray-400 border-gray-600" },
};

export const CREDENTIAL_TYPE_OPTIONS = Object.entries(TYPE_CONFIG).map(([value, { label }]) => ({ value, label }));

export default function CredentialTypeBadge({ type }: { type: string }) {
  const cfg = TYPE_CONFIG[type] ?? { label: type, cls: "bg-gray-700 text-gray-400 border-gray-600" };
  return (
    <span className={`text-xs px-2 py-0.5 rounded border font-medium whitespace-nowrap ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
