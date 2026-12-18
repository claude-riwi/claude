// FLUJO SEGURIDAD: [1] hashPassword -> salt 16B + PBKDF2-HMAC-SHA256 (600k iter) | [2] verifyPassword -> re-deriva y compara en tiempo constante.

const PBKDF2_ITERATIONS = 600000;
const SALT_BYTES = 16;
const KEY_BITS = 256;
const ALGORITHM_TAG = "pbkdf2_sha256";

function bytesToHex(bytes) {
    return Array.from(bytes)
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

function hexToBytes(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
        bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
    }
    return bytes;
}

function constantTimeEqual(a, b) {
    if (a.length !== b.length) {
        return false;
    }

    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return diff === 0;
}

async function derivePbkdf2Hash(plainText, saltBytes, iterations) {
    const encodedPassword = new TextEncoder().encode(plainText);
    const keyMaterial = await crypto.subtle.importKey(
        "raw",
        encodedPassword,
        { name: "PBKDF2" },
        false,
        ["deriveBits"]
    );

    const derivedBits = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: saltBytes,
            iterations,
            hash: "SHA-256",
        },
        keyMaterial,
        KEY_BITS
    );

    return bytesToHex(new Uint8Array(derivedBits));
}

export async function hashPassword(plainText) {
    if (typeof plainText !== "string" || plainText.length === 0) {
        throw new Error("La contraseña debe ser una cadena de texto no vacía.");
    }

    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const derivedHex = await derivePbkdf2Hash(plainText, salt, PBKDF2_ITERATIONS);

    return `${ALGORITHM_TAG}$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${derivedHex}`;
}

export async function verifyPassword(plainText, storedHash) {
    if (typeof plainText !== "string" || typeof storedHash !== "string") {
        return false;
    }

    const parts = storedHash.trim().split("$");
    if (parts.length !== 4) {
        return false;
    }

    const [algorithm, iterStr, saltHex, hashHex] = parts;
    const iterations = Number(iterStr);

    if (
        algorithm !== ALGORITHM_TAG ||
        !Number.isInteger(iterations) ||
        iterations < 100000 ||
        !/^[a-f0-9]{32,}$/i.test(saltHex) ||
        !/^[a-f0-9]{64}$/i.test(hashHex)
    ) {
        return false;
    }

    const candidateHex = await derivePbkdf2Hash(
        plainText,
        hexToBytes(saltHex),
        iterations
    );

    return constantTimeEqual(candidateHex, hashHex.toLowerCase());
}