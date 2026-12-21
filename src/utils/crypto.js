// Web Crypto API tabanlı SHA-256 hash
// Gerçek güvenlik için Faz 3'te sunucu tarafı bcrypt'e geçilecek

export async function hashPassword(plain) {
  const enc = new TextEncoder().encode(plain);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPassword(plain, hash) {
  if (!hash) return false;
  const h = await hashPassword(plain);
  return h === hash;
}
