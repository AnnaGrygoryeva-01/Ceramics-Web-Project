import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSession, isValidSession, SESSION_HOURS } from "@/server/admin/credentials";

// The admin pages live in src/app/admin, but are only reached at the secret path
// in ADMIN_PATH (see src/proxy.ts), with the login in ADMIN_USERNAME and
// ADMIN_PASSWORD_HASH. Without all four settings the admin is switched off.
export function adminSettings() {
  const { ADMIN_PATH, ADMIN_USERNAME, ADMIN_PASSWORD_HASH, ADMIN_SESSION_SECRET } = process.env;
  if (!ADMIN_PATH || !ADMIN_USERNAME || !ADMIN_PASSWORD_HASH || !ADMIN_SESSION_SECRET) return null;
  return { path: ADMIN_PATH, username: ADMIN_USERNAME, passwordHash: ADMIN_PASSWORD_HASH, secret: ADMIN_SESSION_SECRET };
}

// A link inside the admin, at its secret path, e.g. adminHref("/orders")
export const adminHref = (path = "") => `/${process.env.ADMIN_PATH}${path}`;

const COOKIE = "admin_session";

export async function isLoggedIn() {
  // Checked on every request, never when a page is built ahead of time: whether
  // a login has expired depends on the time now
  await connection();
  const settings = adminSettings();
  if (!settings) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  return isValidSession(settings.secret, settings.passwordHash, token);
}

// Every admin page and server action starts with this. Server actions can be
// called directly, so each checks for itself rather than trusting the page.
export async function requireAdmin() {
  if (!(await isLoggedIn())) redirect(adminHref("/login"));
}

export async function startSession() {
  const settings = adminSettings();
  if (!settings) return;
  (await cookies()).set(COOKIE, createSession(settings.secret, settings.passwordHash), {
    httpOnly: true, // Not readable by scripts on the page
    secure: process.env.NODE_ENV === "production", // Only sent over https
    sameSite: "strict", // Not sent when another site links or posts here
    path: `/${settings.path}`, // Only sent to the admin pages
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: adminHref() });
}
