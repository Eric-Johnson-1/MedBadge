/**
 * AES-256-GCM encryption service for sensitive metadata.
 * Key derivation: wallet signature → SHA-256 → AES-256 key.
 * Designed for Self-Sovereign Data — user holds the key, able to destroy it for GDPR compliance.
 */

/** Derive an AES-256-GCM encryption key from a wallet signature */
export async function deriveEncryptionKey(signature: string): Promise<CryptoKey> {
    // Use the signature as entropy to derive a deterministic AES-256 key
    const keyMaterial = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature));

    return crypto.subtle.importKey("raw", keyMaterial, { name: "AES-GCM" }, false, [
        "encrypt",
        "decrypt",
    ]);
}

/** Encrypt plaintext data using AES-256-GCM */
export async function encryptData(
    plaintext: string,
    key: CryptoKey,
): Promise<{ ciphertext: string; iv: string }> {
    // Generate a random 96-bit IV (recommended for AES-GCM)
    const iv = crypto.getRandomValues(new Uint8Array(12));

    const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(plaintext),
    );

    return {
        ciphertext: Buffer.from(encrypted).toString("base64"),
        iv: Buffer.from(iv).toString("base64"),
    };
}

/** Decrypt data that was encrypted with encryptData() */
export async function decryptData(
    ciphertext: string,
    iv: string,
    key: CryptoKey,
): Promise<string> {
    const encryptedBuffer = Buffer.from(ciphertext, "base64");
    const ivBuffer = Buffer.from(iv, "base64");

    const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: ivBuffer },
        key,
        encryptedBuffer,
    );

    return new TextDecoder().decode(decrypted);
}

/**
 * Full encryption flow:
 * 1. Derive key from wallet signature
 * 2. Encrypt the data
 * 3. Return encrypted data + IV (key is NOT stored — user holds it)
 */
export async function encryptWithSignature(
    data: string,
    signature: string,
): Promise<{ ciphertext: string; iv: string }> {
    const key = await deriveEncryptionKey(signature);
    return encryptData(data, key);
}
