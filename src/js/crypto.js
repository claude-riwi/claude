export async function hashPassword(plainText) {
    if (typeof plainText !== "string" || plainText.length === 0) {
        throw new Error("La contraseña debe ser una cadena de texto no vacía.");
    }

    const encoded = new TextEncoder().encode(plainText);
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
    const hashBytes = Array.from(new Uint8Array(hashBuffer));

    return hashBytes
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

export async function verifyPassword(plainText, storedHash) {
    if (typeof plainText !== "string" || typeof storedHash !== "string") {
        return false;
    }

    const normalizedStored = storedHash.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(normalizedStored)) {
        return false;
    }

    const candidateHash = await hashPassword(plainText);

    let diff = 0;
    for (let i = 0; i < candidateHash.length; i++) {
        diff |= candidateHash.charCodeAt(i) ^ normalizedStored.charCodeAt(i);
    }

    return diff === 0;
}