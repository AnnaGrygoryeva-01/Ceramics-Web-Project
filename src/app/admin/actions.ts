"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sameText, verifyPassword } from "@/server/admin/credentials";
import { createRateLimit } from "@/server/application/rate-limit";
import { adminHref, adminSettings, endSession, startSession } from "./session";

// username: kept so it stays filled in after a mistake
export type LoginState = { error: string; username?: string } | null;

// Slows down guessing: a few wrong tries per visitor, and a cap for everyone
// together. Only failed logins count.
const perVisitor = createRateLimit({ max: 8, windowMs: 15 * 60 * 1000 });
const everyone = createRateLimit({ max: 40, windowMs: 60 * 60 * 1000 });

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const settings = adminSettings();
  if (!settings) return { error: "The admin isn't set up." };

  const list = await headers();
  const visitor = list.get("x-forwarded-for")?.split(",")[0].trim() || list.get("x-real-ip") || "unknown";
  if (perVisitor.isBlocked(visitor) || everyone.isBlocked("all")) {
    return { error: "Too many wrong tries. Please wait 15 minutes and try again." };
  }

  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  // Both checked every time, so the reply doesn't reveal which one was wrong
  const rightUser = sameText(username.trim().toLowerCase(), settings.username.toLowerCase());
  const rightPassword = verifyPassword(password, settings.passwordHash);
  if (!rightUser || !rightPassword) {
    perVisitor.allow(visitor);
    everyone.allow("all");
    return { error: "Wrong username or password.", username };
  }

  await startSession();
  redirect(adminHref());
}

export async function logoutAction() {
  await endSession();
  redirect(adminHref("/login"));
}
