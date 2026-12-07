import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { HONEYPOT } from "@/app/contact/limits";
import type { Collection } from "@/lib/products";

const join = vi.fn();
const collections: Record<string, Collection> = {
  floral: { slug: "floral", name: "Floral", description: "", comingSoon: true },
  xmas: { slug: "xmas", name: "Christmas", description: "", waitlist: true },
  brushes: { slug: "brushes", name: "Brushes", description: "" },
};
let ip = "1.2.3.4";
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": `${ip}, 10.0.0.1` }) }));
vi.mock("@/server/composition", () => ({
  getWaitlistStore: () => ({ join }),
  getMailer: () => null,
  unsubscribeLinks: () => ({ page: "https://example.com/unsubscribe", oneClick: "https://example.com/api/unsubscribe" }),
  shopDetails: { name: "Shop", url: "https://example.com", replyTo: "shop@example.com" },
  catalogueReader: { getCollection: async (slug: string) => collections[slug] ?? null },
}));

const { joinWaitlistAction } = await import("./waitlist-actions");

function form(fields: Record<string, string>) {
  const data = new FormData();
  // Opened 5 seconds ago, as a person would have
  const started = String(Date.now() - 5000);
  for (const [name, value] of Object.entries({ email: "ada@example.com", collection: "floral", started, ...fields })) {
    data.set(name, value);
  }
  return data;
}

let visitor = 0;
beforeEach(() => {
  // A new visitor each test, so the per-visitor limit doesn't carry over
  ip = `1.2.3.${++visitor}`;
  join.mockResolvedValue({ added: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  join.mockReset();
  vi.restoreAllMocks();
});

describe("joinWaitlistAction", () => {
  test("saves the signup, with promo emails only when ticked", async () => {
    expect(await joinWaitlistAction(null, form({}))).toMatchObject({ ok: true });
    expect(join).toHaveBeenLastCalledWith(expect.objectContaining({ email: "ada@example.com", collection: "floral", promoEmails: false }));

    await joinWaitlistAction(null, form({ collection: "xmas", promo: "on" }));
    expect(join).toHaveBeenLastCalledWith(expect.objectContaining({ collection: "xmas", promoEmails: true }));
  });

  test("turns down a collection without a waitlist, or an unknown one", async () => {
    for (const collection of ["brushes", "nope"]) {
      expect(await joinWaitlistAction(null, form({ collection }))).toEqual({ ok: false, message: "Sorry, this waitlist isn't open." });
    }
    expect(join).not.toHaveBeenCalled();
  });

  test("a bot filling the honeypot is told it worked, and nothing is saved", async () => {
    expect(await joinWaitlistAction(null, form({ [HONEYPOT]: "spam" }))).toMatchObject({ ok: true });
    expect(join).not.toHaveBeenCalled();
  });

  test("a form sent too quickly, or without its start time, is treated as a bot", async () => {
    expect(await joinWaitlistAction(null, form({ started: String(Date.now() - 500) }))).toMatchObject({ ok: true });
    expect(await joinWaitlistAction(null, form({ started: "" }))).toMatchObject({ ok: true });
    expect(join).not.toHaveBeenCalled();
  });

  test("allows a few signups per visitor, then asks them to wait", async () => {
    for (let i = 0; i < 5; i++) {
      expect(await joinWaitlistAction(null, form({ email: `ada${i}@example.com` }))).toMatchObject({ ok: true });
    }
    expect(await joinWaitlistAction(null, form({ email: "ada9@example.com" }))).toEqual({
      ok: false,
      message: "Too many signups from here. Please try again later.",
    });
    expect(join).toHaveBeenCalledTimes(5);

    ip = "5.6.7.8"; // Someone else is unaffected
    expect(await joinWaitlistAction(null, form({}))).toMatchObject({ ok: true });
  });

  test("says so if the database can't be reached", async () => {
    join.mockRejectedValue(new Error("no such table: waitlist"));
    expect(await joinWaitlistAction(null, form({}))).toEqual({
      ok: false,
      message: "Sorry, something went wrong. Please try again in a moment.",
    });
  });
});
