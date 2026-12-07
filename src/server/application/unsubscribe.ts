import { createHmac, timingSafeEqual } from "node:crypto";
import type { WaitlistStore } from "../ports/waitlist";

// An unsubscribe link carries the email and a signature made with a secret only
// the server knows, so nobody can unsubscribe someone else by editing the link,
// and nothing extra needs storing. The same link works for as long as the secret
// stays the same.

export function unsubscribeToken(secret: string, email: string) {
  return createHmac("sha256", secret).update(email.trim().toLowerCase()).digest("base64url");
}

export function isValidUnsubscribe(secret: string, email: string, token: string) {
  const expected = Buffer.from(unsubscribeToken(secret, email));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// The page a person lands on from the link in an email (see src/app/unsubscribe)
export function unsubscribeUrl(siteUrl: string, secret: string, email: string) {
  const url = new URL("/unsubscribe", siteUrl);
  url.searchParams.set("email", email);
  url.searchParams.set("token", unsubscribeToken(secret, email));
  return url.toString();
}

// Where an email client's own Unsubscribe button posts to (RFC 8058 one-click)
export function oneClickUnsubscribeUrl(siteUrl: string, secret: string, email: string) {
  const url = new URL(unsubscribeUrl(siteUrl, secret, email));
  url.pathname = "/api/unsubscribe";
  return url.toString();
}

// Takes the email off every waitlist, which also ends any promo emails. False
// if the link isn't genuine. Unsubscribing twice is fine.
export async function unsubscribe(
  { store, secret }: { store: Pick<WaitlistStore, "remove">; secret: string },
  email: string,
  token: string,
) {
  if (!email || !token || !isValidUnsubscribe(secret, email, token)) return false;
  await store.remove(email.trim().toLowerCase());
  return true;
}
