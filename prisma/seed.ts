import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import "dotenv/config";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const ROLES = [
  { roleName: "super_admin", description: "Full access to everything" },
  { roleName: "admin", description: "Can add/edit all records" },
  { roleName: "tech_lead", description: "Technical lead / dev lead access" },
  { roleName: "developer", description: "DEV/SIT/UAT read access" },
  { roleName: "qa", description: "SIT/UAT test credential access" },
  { roleName: "infra", description: "Server/IP/Domain/Access read access" },
  { roleName: "viewer", description: "General read-only, no password visibility" },
  { roleName: "auditor", description: "Audit log read access" },
];

const PERMISSIONS = [
  // Systems
  { permissionKey: "system.view", permissionName: "View Systems" },
  { permissionKey: "system.create", permissionName: "Create System" },
  { permissionKey: "system.edit", permissionName: "Edit System" },
  { permissionKey: "system.disable", permissionName: "Disable System" },
  { permissionKey: "system.delete", permissionName: "Delete System" },
  // Environments
  { permissionKey: "environment.view", permissionName: "View Environments" },
  { permissionKey: "environment.create", permissionName: "Create Environment" },
  { permissionKey: "environment.edit", permissionName: "Edit Environment" },
  { permissionKey: "environment.disable", permissionName: "Disable Environment" },
  // Credentials
  { permissionKey: "credential.view", permissionName: "View Credentials (masked)" },
  { permissionKey: "credential.create", permissionName: "Create Credential" },
  { permissionKey: "credential.edit", permissionName: "Edit Credential" },
  { permissionKey: "credential.disable", permissionName: "Disable Credential" },
  { permissionKey: "credential.reveal", permissionName: "Reveal Password" },
  { permissionKey: "credential.reveal.prod", permissionName: "Reveal PROD Password" },
  { permissionKey: "credential.copy", permissionName: "Copy Password" },
  // Audit
  { permissionKey: "audit.view", permissionName: "View Audit Logs" },
  // Users & Roles
  { permissionKey: "user.manage", permissionName: "Manage Users" },
  { permissionKey: "role.manage", permissionName: "Manage Roles & Permissions" },
  // Export
  { permissionKey: "export.system", permissionName: "Export Systems" },
  { permissionKey: "export.credential", permissionName: "Export Credentials (no password)" },
  { permissionKey: "export.credential.password", permissionName: "Export Credentials with Password" },
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: PERMISSIONS.map((p) => p.permissionKey),
  admin: [
    "system.view", "system.create", "system.edit", "system.disable",
    "environment.view", "environment.create", "environment.edit", "environment.disable",
    "credential.view", "credential.create", "credential.edit", "credential.disable",
    "credential.reveal", "credential.copy",
    "audit.view",
    "export.system", "export.credential",
  ],
  tech_lead: [
    "system.view", "environment.view",
    "credential.view", "credential.reveal", "credential.copy",
    "audit.view", "export.system",
  ],
  developer: [
    "system.view", "environment.view",
    "credential.view", "credential.reveal", "credential.copy",
  ],
  qa: [
    "system.view", "environment.view",
    "credential.view", "credential.reveal", "credential.copy",
  ],
  infra: [
    "system.view", "environment.view",
    "credential.view", "credential.reveal",
  ],
  viewer: [
    "system.view", "environment.view", "credential.view",
  ],
  auditor: [
    "system.view", "audit.view",
  ],
};

async function main() {
  console.log("Seeding roles...");
  const roleMap: Record<string, string> = {};
  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { roleName: r.roleName },
      update: {},
      create: r,
    });
    roleMap[r.roleName] = role.id;
  }

  console.log("Seeding permissions...");
  const permMap: Record<string, string> = {};
  for (const p of PERMISSIONS) {
    const perm = await prisma.permission.upsert({
      where: { permissionKey: p.permissionKey },
      update: {},
      create: p,
    });
    permMap[p.permissionKey] = perm.id;
  }

  console.log("Seeding role permissions...");
  for (const [roleName, keys] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roleMap[roleName];
    for (const key of keys) {
      const permissionId = permMap[key];
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: {},
        create: { roleId, permissionId },
      });
    }
  }

  console.log("Seeding super admin user...");
  const superAdminRoleId = roleMap["super_admin"];
  const hash = await bcrypt.hash("Admin@1234", 12);
  await prisma.user.upsert({
    where: { username: "superadmin" },
    update: {},
    create: {
      name: "Super Admin",
      email: "superadmin@company.local",
      username: "superadmin",
      passwordHash: hash,
      roleId: superAdminRoleId,
      status: "ACTIVE",
    },
  });

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
