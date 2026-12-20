/**
 * Deterministic document ID generator using SHA-256 of the canonical LinkedIn URL.
 * Produces stable, Firestore-safe IDs like: "li_a1b2c3d4e5f60718293a4b5c"
 */
export async function urlToDocumentId(canonicalUrl) {
  const normalized = String(canonicalUrl || '')
    .trim()
    .toLowerCase()
    .replace(/\/+$/, '');

  if (!normalized) {
    throw new Error('Cannot generate document ID for empty URL');
  }

  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);

  if (globalThis.crypto?.subtle?.digest) {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    const bytes = Array.from(new Uint8Array(hashBuffer));
    const hex = bytes
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 24);
    return `li_${hex}`;
  }

  // Fallback for environments without Web Crypto subtle API
  let h1 = 0xdeadbeef ^ normalized.length;
  let h2 = 0x41c6ce57 ^ normalized.length;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `li_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}
