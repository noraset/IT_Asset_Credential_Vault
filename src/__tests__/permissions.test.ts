import { describe, it, expect } from "vitest";
import { hasPermission, hasAnyPermission, PERMISSIONS } from "@/lib/permissions";

describe("hasPermission", () => {
  const userPerms = [
    PERMISSIONS.SYSTEM_VIEW,
    PERMISSIONS.CREDENTIAL_VIEW,
    PERMISSIONS.CREDENTIAL_REVEAL,
  ];

  it("returns true when user has the required permission", () => {
    expect(hasPermission(userPerms, PERMISSIONS.SYSTEM_VIEW)).toBe(true);
  });

  it("returns false when user does not have the required permission", () => {
    expect(hasPermission(userPerms, PERMISSIONS.SYSTEM_CREATE)).toBe(false);
  });

  it("returns true when user has ALL required permissions (array)", () => {
    expect(
      hasPermission(userPerms, [PERMISSIONS.SYSTEM_VIEW, PERMISSIONS.CREDENTIAL_VIEW])
    ).toBe(true);
  });

  it("returns false when user is missing one of the required permissions (array)", () => {
    expect(
      hasPermission(userPerms, [PERMISSIONS.SYSTEM_VIEW, PERMISSIONS.SYSTEM_CREATE])
    ).toBe(false);
  });

  it("returns false for empty user permissions", () => {
    expect(hasPermission([], PERMISSIONS.SYSTEM_VIEW)).toBe(false);
  });

  it("returns true for super_admin who has all permissions", () => {
    const allPerms = Object.values(PERMISSIONS);
    for (const perm of allPerms) {
      expect(hasPermission(allPerms, perm)).toBe(true);
    }
  });
});

describe("hasAnyPermission", () => {
  const userPerms = [PERMISSIONS.SYSTEM_VIEW, PERMISSIONS.CREDENTIAL_VIEW];

  it("returns true when user has at least one of the required permissions", () => {
    expect(
      hasAnyPermission(userPerms, [PERMISSIONS.SYSTEM_VIEW, PERMISSIONS.SYSTEM_CREATE])
    ).toBe(true);
  });

  it("returns false when user has none of the required permissions", () => {
    expect(
      hasAnyPermission(userPerms, [PERMISSIONS.SYSTEM_CREATE, PERMISSIONS.USER_MANAGE])
    ).toBe(false);
  });

  it("returns false for empty user permissions", () => {
    expect(hasAnyPermission([], [PERMISSIONS.SYSTEM_VIEW])).toBe(false);
  });

  it("returns false for empty required list", () => {
    expect(hasAnyPermission(userPerms, [])).toBe(false);
  });
});

describe("PERMISSIONS constants", () => {
  it("all permission values are non-empty strings", () => {
    for (const key of Object.keys(PERMISSIONS)) {
      const val = PERMISSIONS[key as keyof typeof PERMISSIONS];
      expect(typeof val).toBe("string");
      expect(val.length).toBeGreaterThan(0);
    }
  });

  it("has no duplicate permission values", () => {
    const values = Object.values(PERMISSIONS);
    const unique = new Set(values);
    expect(unique.size).toBe(values.length);
  });

  it("credential.reveal.prod is more restrictive than credential.reveal", () => {
    const basicRevealPerms = [PERMISSIONS.CREDENTIAL_REVEAL];
    expect(hasPermission(basicRevealPerms, PERMISSIONS.CREDENTIAL_REVEAL)).toBe(true);
    expect(hasPermission(basicRevealPerms, PERMISSIONS.CREDENTIAL_REVEAL_PROD)).toBe(false);
  });

  // Edge Cases
  it("returns false for an unknown permission string not in PERMISSIONS enum", () => {
    const perms = Object.values(PERMISSIONS);
    expect(hasPermission(perms, "nonexistent.permission" as never)).toBe(false);
  });

  it("returns false when required permission is an empty string", () => {
    const perms = [PERMISSIONS.SYSTEM_VIEW];
    expect(hasPermission(perms, "" as never)).toBe(false);
  });

  it("hasAnyPermission returns false when all required are unknown strings", () => {
    const perms = Object.values(PERMISSIONS);
    expect(hasAnyPermission(perms, ["fake.perm.a" as never, "fake.perm.b" as never])).toBe(false);
  });
});
