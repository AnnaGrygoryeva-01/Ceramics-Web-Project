import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// The admin's password is never stored, only a scrypt hash of it (a slow,
// salted hash, so a leaked hash can't practically be turned back into the
// password). Written "scrypt:<salt>:<hash>", without $ signs, which .env files
// would try to expand.
export function hashPassword(password: string, salt = randomBytes(16)) {
  const hash = scryptSync(password, salt, 64);
  return `scrypt:${salt.toString("base64url")}:${hash.toString("base64url")}`;
}

export function verifyPassword(password: string, stored: string) {
  const [kind, salt, hash] = stored.split(":");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = scryptSync(password, Buffer.from(salt, "base64url"), expected.length);
  return timingSafeEqual(actual, expected);
}

// Compares without leaking how much of the text matched through timing
export function sameText(a: string, b: string) {
  const x = createHmac("sha256", "compare").update(a).digest();
  const y = createHmac("sha256", "compare").update(b).digest();
  return timingSafeEqual(x, y);
}

export const SESSION_HOURS = 12;

// A login lasts SESSION_HOURS. The cookie holds when it ends and a signature
// over that, made with a server secret and the password hash, so it can't be
// forged or extended, and changing the password ends every login.
export function createSession(secret: string, passwordHash: string, now = Date.now()) {
  const expires = now + SESSION_HOURS * 60 * 60 * 1000;
  return `${expires}.${sign(secret, passwordHash, expires)}`;
}

export function isValidSession(secret: string, passwordHash: string, token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const [expiresText, signature] = token.split(".");
  const expires = Number(expiresText);
  if (!Number.isFinite(expires) || expires <= now || !signature) return false;
  const expected = Buffer.from(sign(secret, passwordHash, expires));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function sign(secret: string, passwordHash: string, expires: number) {
  return createHmac("sha256", secret).update(`admin:${passwordHash}:${expires}`).digest("base64url");
}

// A password that's long and random but still easy to type: four groups of
// five letters and digits, without look-alikes such as 0/o and 1/l
export function generatePassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(20);
  const chars = Array.from(bytes, (b) => letters[b % letters.length]);
  return [0, 5, 10, 15].map((i) => chars.slice(i, i + 5).join("")).join("-");
}
