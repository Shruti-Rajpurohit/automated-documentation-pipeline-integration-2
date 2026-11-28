import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

function encryptionKey(): Buffer {
  const secret = process.env.DOCLINE_ENCRYPTION_KEY || process.env.DOCLINE_SESSION_SECRET;
  if (!secret) throw new Error("DOCLINE_ENCRYPTION_KEY or DOCLINE_SESSION_SECRET is required to encrypt workspace secrets.");
  if (process.env.NODE_ENV === "production" && secret.length < 32) {
    throw new Error("The workspace encryption secret must be at least 32 characters in production.");
  }
  return createHash("sha256").update(secret, "utf8").digest();
}

export function encryptSecret(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
}

export function decryptSecret(value: string): string {
  const [version, ivHex, tagHex, ciphertextHex, ...extra] = value.split(":");
  if (version !== "v1" || !ivHex || !tagHex || !ciphertextHex || extra.length ||
      !/^[a-f0-9]{24}$/i.test(ivHex) || !/^[a-f0-9]{32}$/i.test(tagHex) ||
      !/^(?:[a-f0-9]{2})*$/i.test(ciphertextHex)) {
    throw new Error("Stored workspace credential has an invalid encrypted format.");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
}
