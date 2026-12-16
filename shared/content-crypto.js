const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const iterations = 600_000;

function context(experienceId) {
  return encoder.encode("la-ocasion:v1:" + experienceId);
}

async function deriveKey(password, salt, usage) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, [usage],
  );
}

function toBase64(bytes) {
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
  }
  return btoa(chunks.join(""));
}

function fromBase64(encoded) {
  return Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
}

/** Seal a JSON payload for one route. Only the local build tool uses this operation. */
export async function sealContent(content, password, experienceId) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, "encrypt");
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: context(experienceId) },
    key, encoder.encode(JSON.stringify(content)),
  );
  return { version: 1, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(encrypted)) };
}

/** Open an authenticated payload in memory. Different routes cannot share a sealed file. */
export async function openContent(envelope, password, experienceId) {
  if (envelope?.version !== 1) throw new Error("Unsupported sealed content format");
  const salt = fromBase64(envelope.salt);
  const iv = fromBase64(envelope.iv);
  if (salt.length !== 16 || iv.length !== 12) throw new Error("Invalid sealed content");
  const key = await deriveKey(password, salt, "decrypt");
  const clear = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: context(experienceId) },
    key, fromBase64(envelope.data),
  );
  return JSON.parse(decoder.decode(clear));
}
