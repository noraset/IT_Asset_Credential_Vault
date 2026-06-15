import { describe, it, expect, beforeAll } from "vitest";

// Set the env var before importing the module
process.env.ENCRYPTION_KEY = "test-encryption-key-for-vitest-32chars";

import { encrypt, decrypt } from "@/lib/encryption";

describe("encrypt / decrypt", () => {
  it("round-trips a plain text string", () => {
    const original = "MySecretPassword123!";
    const encrypted = encrypt(original);
    expect(encrypted).not.toBe(original);
    expect(decrypt(encrypted)).toBe(original);
  });

  it("produces different ciphertext each call (random IV)", () => {
    const text = "SameText";
    const c1 = encrypt(text);
    const c2 = encrypt(text);
    expect(c1).not.toBe(c2);
  });

  it("decrypts to the original even with special characters", () => {
    const original = 'P@$$w0rd "with" <special> & chars!';
    expect(decrypt(encrypt(original))).toBe(original);
  });

  it("decrypts a Thai string correctly", () => {
    const original = "รหัสผ่านภาษาไทย";
    expect(decrypt(encrypt(original))).toBe(original);
  });

  it("returns empty string when decrypting empty string", () => {
    expect(decrypt("")).toBe("");
  });
});
