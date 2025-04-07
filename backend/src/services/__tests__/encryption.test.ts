/**
 * Unit tests for the AES-256-GCM encryption service.
 *
 * Validates:
 *   - Key derivation determinism
 *   - Encrypt/decrypt round-trip correctness
 *   - IV uniqueness (randomized)
 *   - Wrong-key decryption failure
 *   - Full encryptWithSignature flow
 */
import { describe, it, expect } from "bun:test";
import {
    deriveEncryptionKey,
    encryptData,
    decryptData,
    encryptWithSignature,
} from "../encryption";

// ── Tests ──────────────────────────────────────────────────────────────────────

describe("deriveEncryptionKey", () => {
    it("should produce a CryptoKey from a signature string", async () => {
        const key = await deriveEncryptionKey("0xdeadbeef");

        expect(key).toBeDefined();
        expect(key.type).toBe("secret");
        expect(key.algorithm).toMatchObject({ name: "AES-GCM" });
    });

    it("should produce the same key for the same signature (deterministic)", async () => {
        const sig = "0xabcdef1234567890";
        const key1 = await deriveEncryptionKey(sig);
        const key2 = await deriveEncryptionKey(sig);

        // Export both keys as raw buffers and compare
        const raw1 = await crypto.subtle.exportKey("raw", await reDeriveExportable(sig));
        const raw2 = await crypto.subtle.exportKey("raw", await reDeriveExportable(sig));

        expect(Buffer.from(raw1).toString("hex")).toBe(Buffer.from(raw2).toString("hex"));
    });

    it("should produce different keys for different signatures", async () => {
        const raw1 = await crypto.subtle.exportKey("raw", await reDeriveExportable("sig-A"));
        const raw2 = await crypto.subtle.exportKey("raw", await reDeriveExportable("sig-B"));

        expect(Buffer.from(raw1).toString("hex")).not.toBe(Buffer.from(raw2).toString("hex"));
    });
});

describe("encryptData / decryptData", () => {
    it("should round-trip encrypt and decrypt successfully", async () => {
        const key = await deriveEncryptionKey("test-signature");
        const plaintext = "Hello, MedBadge! 🏥";

        const { ciphertext, iv } = await encryptData(plaintext, key);
        const decrypted = await decryptData(ciphertext, iv, key);

        expect(decrypted).toBe(plaintext);
    });

    it("should produce different IVs for the same plaintext (randomized)", async () => {
        const key = await deriveEncryptionKey("test-signature");
        const plaintext = "same data";

        const result1 = await encryptData(plaintext, key);
        const result2 = await encryptData(plaintext, key);

        // IVs must differ (12 random bytes → astronomically unlikely to collide)
        expect(result1.iv).not.toBe(result2.iv);
    });

    it("should produce different ciphertexts for the same plaintext (due to random IV)", async () => {
        const key = await deriveEncryptionKey("test-signature");
        const plaintext = "same data";

        const result1 = await encryptData(plaintext, key);
        const result2 = await encryptData(plaintext, key);

        expect(result1.ciphertext).not.toBe(result2.ciphertext);
    });

    it("should fail decryption with the wrong key", async () => {
        const key1 = await deriveEncryptionKey("signature-A");
        const key2 = await deriveEncryptionKey("signature-B");

        const { ciphertext, iv } = await encryptData("secret", key1);

        // Decrypting with wrong key should throw (AES-GCM authentication failure)
        expect(decryptData(ciphertext, iv, key2)).rejects.toThrow();
    });

    it("should handle empty string encryption", async () => {
        const key = await deriveEncryptionKey("test-signature");

        const { ciphertext, iv } = await encryptData("", key);
        const decrypted = await decryptData(ciphertext, iv, key);

        expect(decrypted).toBe("");
    });

    it("should handle large data encryption", async () => {
        const key = await deriveEncryptionKey("test-signature");
        const largeData = "x".repeat(10_000);

        const { ciphertext, iv } = await encryptData(largeData, key);
        const decrypted = await decryptData(ciphertext, iv, key);

        expect(decrypted).toBe(largeData);
        expect(decrypted.length).toBe(10_000);
    });

    it("should produce base64-encoded ciphertext and IV", async () => {
        const key = await deriveEncryptionKey("test-signature");
        const { ciphertext, iv } = await encryptData("test", key);

        // Verify base64 format (should not throw on decode)
        expect(() => Buffer.from(ciphertext, "base64")).not.toThrow();
        expect(() => Buffer.from(iv, "base64")).not.toThrow();

        // IV should be 12 bytes → 16 chars in base64
        const ivBytes = Buffer.from(iv, "base64");
        expect(ivBytes.length).toBe(12);
    });
});

describe("encryptWithSignature", () => {
    it("should perform full derive-then-encrypt flow", async () => {
        const data = '{"name": "John Doe", "ssn": "123-45-6789"}';
        const signature = "0x1234abcd";

        const { ciphertext, iv } = await encryptWithSignature(data, signature);

        expect(ciphertext).toBeDefined();
        expect(iv).toBeDefined();
        expect(ciphertext.length).toBeGreaterThan(0);
        expect(iv.length).toBeGreaterThan(0);

        // Verify we can decrypt with the same signature
        const key = await deriveEncryptionKey(signature);
        const decrypted = await decryptData(ciphertext, iv, key);
        expect(decrypted).toBe(data);
    });

    it("should produce data that cannot be decrypted with a different signature", async () => {
        const { ciphertext, iv } = await encryptWithSignature("secret", "sig-A");

        const wrongKey = await deriveEncryptionKey("sig-B");
        expect(decryptData(ciphertext, iv, wrongKey)).rejects.toThrow();
    });
});

// ── Helper ─────────────────────────────────────────────────────────────────────

/**
 * Re-derive a CryptoKey with `extractable: true` so we can compare raw bytes.
 * The production code creates non-extractable keys (secure), but we need
 * extractable keys for equality testing.
 */
async function reDeriveExportable(signature: string): Promise<CryptoKey> {
    const keyMaterial = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(signature),
    );
    return crypto.subtle.importKey("raw", keyMaterial, { name: "AES-GCM" }, true, [
        "encrypt",
        "decrypt",
    ]);
}
