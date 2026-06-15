import {
  LayoutDashboard,
  Server,
  KeyRound,
  ScrollText,
  Users,
  ShieldCheck,
  Globe,
} from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  permission?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard",    label: "Dashboard",          icon: LayoutDashboard },
  { href: "/systems",      label: "ระบบ (Systems)",      icon: Globe,       permission: PERMISSIONS.SYSTEM_VIEW },
  { href: "/credentials",  label: "Credential Vault",   icon: KeyRound,    permission: PERMISSIONS.CREDENTIAL_VIEW },
  { href: "/audit-logs",   label: "Audit Log",          icon: ScrollText,  permission: PERMISSIONS.AUDIT_VIEW },
  { href: "/users",        label: "จัดการ User",         icon: Users,       permission: PERMISSIONS.USER_MANAGE },
  { href: "/roles",        label: "Role & Permission",  icon: ShieldCheck, permission: PERMISSIONS.ROLE_MANAGE },
  { href: "/infra",        label: "Server / Infra",     icon: Server,      permission: PERMISSIONS.ENVIRONMENT_VIEW },
];
