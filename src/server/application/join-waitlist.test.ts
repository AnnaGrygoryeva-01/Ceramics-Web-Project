import { describe, expect, test, vi } from "vitest";
import type { WaitlistStore } from "../ports/waitlist";
import { EMAIL_MAX_LENGTH, joinWaitlist } from "./join-waitlist";

const now = new Date("2026-12-07T10:00:00Z");

function setup(open = ["floral"]) {
  const store: WaitlistStore = { join: vi.fn(async () => {}) };
  const deps = { store, hasWaitlist: async (slug: string) => open.includes(slug), now };
  return { store, deps };
}

describe("joinWaitlist", () => {
  test("saves the email tidied and lower-cased, with the promo choice", async () => {
    const { store, deps } = setup();
    expect(await joinWaitlist({ email: "  Ada@Example.COM ", collection: "floral", promoEmails: true }, deps)).toEqual({
      ok: true,
    });
    expect(store.join).toHaveBeenCalledWith({ email: "ada@example.com", collection: "floral", promoEmails: true, at: now });
  });

  test.each(["", "ada", "ada@example", "ada @example.com", `${"a".repeat(EMAIL_MAX_LENGTH)}@example.com`])(
    "turns down an invalid email: %j",
    async (email) => {
      const { store, deps } = setup();
      expect(await joinWaitlist({ email, collection: "floral", promoEmails: false }, deps)).toEqual({
        ok: false,
        message: "Please enter a valid email address.",
      });
      expect(store.join).not.toHaveBeenCalled();
    },
  );

  test("only for a collection with a waitlist", async () => {
    const { store, deps } = setup();
    expect(await joinWaitlist({ email: "ada@example.com", collection: "brushes", promoEmails: false }, deps)).toEqual({
      ok: false,
      message: "Sorry, this waitlist isn't open.",
    });
    expect(store.join).not.toHaveBeenCalled();
  });
});
