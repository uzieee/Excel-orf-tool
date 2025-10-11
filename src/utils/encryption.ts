import config from "@/config/config";
import logger from "./logger";

const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const TAG_LENGTH = 128; // bits

async function deriveKey(
  password: string,
  salt: BufferSource
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);

  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    passwordBuffer,
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: config.encryption.keyDerivationIterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function getMachineKey(): string {
  const userAgent = navigator.userAgent;
  const language = navigator.language;
  const platform = navigator.platform;

  return `${userAgent}|${language}|${platform}`;
}

export async function encrypt(plaintext: string): Promise<string> {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(plaintext);

    const salt = window.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));

    const machineKey = getMachineKey();
    const key = await deriveKey(machineKey, salt);

    const encryptedData = await window.crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv,
        tagLength: TAG_LENGTH,
      },
      key,
      data
    );

    const combined = new Uint8Array(
      salt.length + iv.length + encryptedData.byteLength
    );
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(encryptedData), salt.length + iv.length);

    return btoa(String.fromCharCode(...combined));
  } catch (error) {
    logger.error("Encryption failed", error);
    throw new Error("Failed to encrypt data");
  }
}

export async function decrypt(encryptedBase64: string): Promise<string> {
  try {

    const combined = Uint8Array.from(atob(encryptedBase64), (c) =>
      c.charCodeAt(0)
    );

    const salt = combined.slice(0, SALT_LENGTH);
    const iv = combined.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const encryptedData = combined.slice(SALT_LENGTH + IV_LENGTH);

    const machineKey = getMachineKey();
    const key = await deriveKey(machineKey, salt);

    const decryptedData = await window.crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv,
        tagLength: TAG_LENGTH,
      },
      key,
      encryptedData
    );

    const decoder = new TextDecoder();
    return decoder.decode(decryptedData);
  } catch (error) {
    logger.error("Decryption failed", error);
    throw new Error("Failed to decrypt data");
  }
}

export function isCryptoAvailable(): boolean {
  return !!(window.crypto && window.crypto.subtle);
}
