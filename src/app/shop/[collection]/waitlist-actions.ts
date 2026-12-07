"use server";

import { headers } from "next/headers";
import { HONEYPOT } from "@/app/contact/limits";
import { hasWaitlist } from "@/lib/products";
import { joinWaitlist } from "@/server/application/join-waitlist";
import { createRateLimit } from "@/server/application/rate-limit";
import { catalogueReader, getMailer, getWaitlistStore, shopDetails, unsubscribeLinks } from "@/server/composition";
import { MIN_FILL_MS, STARTED_FIELD } from "./waitlist-limits";

export type WaitlistState = { ok: boolean; message: string } | null;

const JOINED: WaitlistState = { ok: true, message: "Thank you! You’re on the waitlist." };

// Spam protection, on top of the honeypot and the time it took to fill in:
// a few signups per visitor per hour, and a cap for the whole site per day so a
// bot spread across many addresses can't fill the table
const perVisitor = createRateLimit({ max: 5, windowMs: 60 * 60 * 1000 });
const sitewide = createRateLimit({ max: 500, windowMs: 24 * 60 * 60 * 1000 });

const TOO_MANY: WaitlistState = { ok: false, message: "Too many signups from here. Please try again later." };

// The visitor's address, from the proxy in front of the app (the first entry is
// the original client), so the limit is per visitor rather than per proxy
async function visitor() {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0].trim() || list.get("x-real-ip") || "unknown";
}

// The waitlist form on a collection page (see WaitlistForm)
export async function joinWaitlistAction(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  // Honeypot filled in, or sent faster than a person could type (or without the
  // page's script setting the start time): a bot. Pretend it worked so it
  // doesn't try again differently.
  if (String(formData.get(HONEYPOT) ?? "") !== "") return JOINED;
  const started = Number(formData.get(STARTED_FIELD));
  if (!started || Date.now() - started < MIN_FILL_MS) return JOINED;

  if (!perVisitor.allow(await visitor())) return TOO_MANY;
  if (!sitewide.allow("all")) return TOO_MANY;

  try {
    const result = await joinWaitlist(
      {
        email: String(formData.get("email") ?? ""),
        collection: String(formData.get("collection") ?? ""),
        promoEmails: formData.get("promo") === "on",
      },
      {
        store: getWaitlistStore(),
        findWaitlist: async (slug) => {
          const collection = await catalogueReader.getCollection(slug);
          return collection && hasWaitlist(collection) ? collection : null;
        },
        mailer: getMailer() ?? undefined,
        shop: shopDetails,
        unsubscribeLinks,
      },
    );
    return result.ok ? JOINED : result;
  } catch (error) {
    console.error("Waitlist: couldn't save the signup", error);
    return { ok: false, message: "Sorry, something went wrong. Please try again in a moment." };
  }
}
