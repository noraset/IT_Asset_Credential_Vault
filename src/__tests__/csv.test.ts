import { describe, it, expect } from "vitest";
import { escapeCsv, csvRow } from "@/lib/csv";

// ─── Happy Path ──────────────────────────────────────────────────────────────

describe("escapeCsv — happy path", () => {
  it("returns a plain string unchanged when no special characters", () => {
    expect(escapeCsv("hello")).toBe("hello");
  });

  it("returns a number as string", () => {
    expect(escapeCsv(42)).toBe("42");
  });

  it("returns empty string for null", () => {
    expect(escapeCsv(null)).toBe("");
  });

  it("returns empty string for undefined", () => {
    expect(escapeCsv(undefined)).toBe("");
  });

  it("wraps value in quotes when it contains a comma", () => {
    expect(escapeCsv("Smith, John")).toBe('"Smith, John"');
  });

  it("wraps value in quotes and doubles internal quotes", () => {
    expect(escapeCsv('say "hello"')).toBe('"say ""hello"""');
  });

  it("wraps value in quotes when it contains a newline", () => {
    const result = escapeCsv("line1\nline2");
    expect(result).toBe('"line1\nline2"');
  });

  it("handles a boolean value", () => {
    expect(escapeCsv(true)).toBe("true");
    expect(escapeCsv(false)).toBe("false");
  });
});

describe("csvRow — happy path", () => {
  it("joins simple columns with commas", () => {
    expect(csvRow(["A", "B", "C"])).toBe("A,B,C");
  });

  it("produces a valid credential CSV header (no Password column)", () => {
    const CREDENTIAL_HEADERS = [
      "SystemCode", "SystemName", "Environment",
      "CredentialType", "CredentialName", "Username",
      "Role", "Purpose", "Owner",
      "ExpireDate", "Status", "Remark",
      "CreatedAt", "UpdatedAt",
    ];
    const header = csvRow(CREDENTIAL_HEADERS);

    // Must have all expected columns
    expect(header).toContain("SystemCode");
    expect(header).toContain("CredentialName");
    expect(header).toContain("Username");

    // MUST NOT contain any password-related column
    expect(header.toLowerCase()).not.toContain("password");
    expect(header.toLowerCase()).not.toContain("encryptedpassword");
    expect(header.toLowerCase()).not.toContain("secret");
  });

  it("produces correct column count for credential header", () => {
    const CREDENTIAL_HEADERS = [
      "SystemCode", "SystemName", "Environment",
      "CredentialType", "CredentialName", "Username",
      "Role", "Purpose", "Owner",
      "ExpireDate", "Status", "Remark",
      "CreatedAt", "UpdatedAt",
    ];
    const header = csvRow(CREDENTIAL_HEADERS);
    expect(header.split(",")).toHaveLength(14);
  });

  it("produces a data row that matches the header column count", () => {
    const headers = ["SystemCode", "SystemName", "Environment", "CredentialType", "CredentialName",
      "Username", "Role", "Purpose", "Owner", "ExpireDate", "Status", "Remark", "CreatedAt", "UpdatedAt"];
    const dataRow = csvRow([
      "HRS", "HR System", "PROD", "DB_USER", "HR DB Admin",
      "hrs_admin", "DBA", "Primary DB access", "ณัฐ พงษ์ไทย",
      "2026-12-31", "ACTIVE", "", "2026-01-01T00:00:00.000Z", "2026-06-01T00:00:00.000Z",
    ]);
    expect(dataRow.split(",")).toHaveLength(headers.length);
  });
});

// ─── Edge Cases ──────────────────────────────────────────────────────────────

describe("escapeCsv — edge cases", () => {
  it("wraps a value that is only commas in quotes", () => {
    // ",,,".includes(",") → true → wrapped → ",,,"
    expect(escapeCsv(",,,")).toBe('",,,"');
  });

  it("wraps and doubles a value that is only double-quotes", () => {
    // '""' contains " → wrapped outer quotes + each " doubled → '""""""'
    expect(escapeCsv('""')).toBe('""""""');
  });

  it("handles a very long string without special chars (no wrapping)", () => {
    const long = "a".repeat(1000);
    expect(escapeCsv(long)).toBe(long);
  });

  it("handles a Thai string without special chars unchanged", () => {
    expect(escapeCsv("รหัสผ่าน")).toBe("รหัสผ่าน");
  });

  it("handles a value with both comma and double-quote", () => {
    const result = escapeCsv('name, "alias"');
    expect(result.startsWith('"')).toBe(true);
    expect(result.endsWith('"')).toBe(true);
    expect(result).toContain('""alias""');
  });

  it("handles zero as a number", () => {
    expect(escapeCsv(0)).toBe("0");
  });
});

describe("csvRow — edge cases", () => {
  it("returns empty string for an empty column array", () => {
    expect(csvRow([])).toBe("");
  });

  it("handles mixed types in a single row", () => {
    const result = csvRow(["text", 42, null, undefined, true]);
    expect(result).toBe("text,42,,,true");
  });

  it("a field with comma does not break column count when split naively", () => {
    // "Smith, John" → quoted → splitting by comma gives MORE than 2 parts
    // This test documents that consumers must use a proper CSV parser, not split(",")
    const result = csvRow(["Smith, John", "Engineer"]);
    // Raw split is naive: '"Smith, John",Engineer'.split(",") → 3 parts
    // Correct parsers handle quoted fields
    expect(result.split(",").length).toBeGreaterThan(2);
    // But the actual value IS correctly quoted
    expect(result).toBe('"Smith, John",Engineer');
  });
});
