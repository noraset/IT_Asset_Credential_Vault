export const PERMISSIONS = {
  // Systems
  SYSTEM_VIEW: "system.view",
  SYSTEM_CREATE: "system.create",
  SYSTEM_EDIT: "system.edit",
  SYSTEM_DISABLE: "system.disable",
  SYSTEM_DELETE: "system.delete",
  // Environments
  ENVIRONMENT_VIEW: "environment.view",
  ENVIRONMENT_CREATE: "environment.create",
  ENVIRONMENT_EDIT: "environment.edit",
  ENVIRONMENT_DISABLE: "environment.disable",
  // Credentials
  CREDENTIAL_VIEW: "credential.view",
  CREDENTIAL_CREATE: "credential.create",
  CREDENTIAL_EDIT: "credential.edit",
  CREDENTIAL_DISABLE: "credential.disable",
  CREDENTIAL_REVEAL: "credential.reveal",
  CREDENTIAL_REVEAL_PROD: "credential.reveal.prod",
  CREDENTIAL_COPY: "credential.copy",
  // Audit
  AUDIT_VIEW: "audit.view",
  // Users & Roles
  USER_MANAGE: "user.manage",
  ROLE_MANAGE: "role.manage",
  // Export
  EXPORT_SYSTEM: "export.system",
  EXPORT_CREDENTIAL: "export.credential",
  EXPORT_CREDENTIAL_PASSWORD: "export.credential.password",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export function hasPermission(
  userPermissions: string[],
  required: PermissionKey | PermissionKey[]
): boolean {
  const required_ = Array.isArray(required) ? required : [required];
  return required_.every((p) => userPermissions.includes(p));
}

export function hasAnyPermission(
  userPermissions: string[],
  required: PermissionKey[]
): boolean {
  return required.some((p) => userPermissions.includes(p));
}

export const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  tech_lead: "Tech Lead",
  developer: "Developer",
  qa: "QA",
  infra: "Infra",
  viewer: "Viewer",
  auditor: "Auditor",
};
