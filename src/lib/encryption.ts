import "server-only";
import CryptoJS from "crypto-js";

function getKeyWordArray(): CryptoJS.lib.WordArray {
  const key = process.env.ENCRYPTION_KEY;
  if (!key || key.length < 32) {
    throw new Error("ENCRYPTION_KEY must be at least 32 characters");
  }
  return CryptoJS.enc.Utf8.parse(key.padEnd(32, "0").slice(0, 32));
}

export function encrypt(plaintext: string): string {
  const iv = CryptoJS.lib.WordArray.random(16);
  const encrypted = CryptoJS.AES.encrypt(plaintext, getKeyWordArray(), {
    iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return iv.toString(CryptoJS.enc.Hex) + ":" + encrypted.toString();
}

export function decrypt(ciphertext: string): string {
  try {
    const [ivHex, cipher] = ciphertext.split(":");
    if (!ivHex || !cipher) return "";
    const iv = CryptoJS.enc.Hex.parse(ivHex);
    const bytes = CryptoJS.AES.decrypt(cipher, getKeyWordArray(), {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch {
    return "";
  }
}
