import { describe, expect, test } from "vitest";
import {
  createSession,
  generatePassword,
  hashPassword,
  isValidSession,
  SESSION_HOURS,
  sameText,
  verifyPassword,
} from "./credentials";

describe("passwords", () => {
  test("only the right password matches its hash, and the hash isn't the password", () => {
    const hash = hashPassword("kiln-glaze-42");
    expect(hash).toMatch(/^scrypt:[\w-]+:[\w-]+$/);
    expect(hash).not.toContain("kiln");
    expect(verifyPassword("kiln-glaze-42", hash)).toBe(true);
    expect(verifyPassword("kiln-glaze-43", hash)).toBe(false);
    expect(verifyPassword("", hash)).toBe(false);
  });

  test("the same password hashes differently each time (salted)", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });

  test("a malformed stored hash never matches", () => {
    expect(verifyPassword("x", "")).toBe(false);
    expect(verifyPassword("x", "md5:abc:def")).toBe(false);
  });

  test("generated passwords are long, random and easy to type", () => {
    const password = generatePassword();
    expect(password).toMatch(/^[a-z2-9]{5}-[a-z2-9]{5}-[a-z2-9]{5}-[a-z2-9]{5}$/);
    expect(generatePassword()).not.toBe(password);
  });

  test("text comparison", () => {
    expect(sameText("anna", "anna")).toBe(true);
    expect(sameText("anna", "anne")).toBe(false);
  });
});

describe("sessions", () => {
  const secret = "server-secret";
  const hash = hashPassword("pw");
  const now = Date.UTC(2026, 11, 7, 12);

  test("valid until it expires", () => {
    const token = createSession(secret, hash, now);
    expect(isValidSession(secret, hash, token, now + 1000)).toBe(true);
    expect(isValidSession(secret, hash, token, now + SESSION_HOURS * 3600_000 + 1)).toBe(false);
  });

  test("can't be forged, extended, or used after the password changes", () => {
    const token = createSession(secret, hash, now);
    const [, signature] = token.split(".");
    const later = now + 100 * 3600_000;
    expect(isValidSession(secret, hash, `${later}.${signature}`, now)).toBe(false); // Extended
    expect(isValidSession("other-secret", hash, token, now)).toBe(false);
    expect(isValidSession(secret, hashPassword("new password"), token, now)).toBe(false);
    expect(isValidSession(secret, hash, undefined, now)).toBe(false);
    expect(isValidSession(secret, hash, "garbage", now)).toBe(false);
  });
});
