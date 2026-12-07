import { describe, expect, test, vi } from "vitest";
import type { Mailer } from "../ports/mailer";
import type { WaitlistStore } from "../ports/waitlist";
import { confirmationEmail, EMAIL_MAX_LENGTH, joinWaitlist } from "./join-waitlist";

const now = new Date("2026-12-07T10:00:00Z");
const shop = { name: "Anna Gry Ceramics", url: "https://annagryceramics.com", replyTo: "anna@example.com" };
const waitlists: Record<string, { name: string }> = { floral: { name: "Floral Collection" } };
const links = { page: "https://shop.test/unsubscribe?x", oneClick: "https://shop.test/api/unsubscribe?x" };
const unsubscribeLinks = () => links;

function setup({ added = true } = {}) {
  const store: WaitlistStore = { join: vi.fn(async () => ({ added })), remove: vi.fn() };
  const mailer: Mailer = { send: vi.fn(async () => {}) };
  const logError = vi.fn();
  const deps = {
    store,
    mailer,
    shop,
    now,
    logError,
    unsubscribeLinks,
    findWaitlist: async (slug: string) => waitlists[slug] ?? null,
  };
  return { store, mailer, logError, deps };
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
      const { store, mailer, deps } = setup();
      expect(await joinWaitlist({ email, collection: "floral", promoEmails: false }, deps)).toEqual({
        ok: false,
        message: "Please enter a valid email address.",
      });
      expect(store.join).not.toHaveBeenCalled();
      expect(mailer.send).not.toHaveBeenCalled();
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

  test("emails a new signup to confirm, naming the collection", async () => {
    const { mailer, deps } = setup();
    await joinWaitlist({ email: "Ada@example.com", collection: "floral", promoEmails: false }, deps);
    expect(mailer.send).toHaveBeenCalledWith(confirmationEmail("ada@example.com", "Floral Collection", false, shop, links));
  });

  test("someone already on the list isn't emailed again", async () => {
    const { mailer, deps } = setup({ added: false });
    expect(await joinWaitlist({ email: "ada@example.com", collection: "floral", promoEmails: true }, deps)).toEqual({
      ok: true,
    });
    expect(mailer.send).not.toHaveBeenCalled();
  });

  test("still joined if the email can't be sent, or email isn't set up", async () => {
    const { mailer, logError, deps } = setup();
    vi.mocked(mailer.send).mockRejectedValue(new Error("Resend is down"));
    expect(await joinWaitlist({ email: "ada@example.com", collection: "floral", promoEmails: false }, deps)).toEqual({
      ok: true,
    });
    expect(logError).toHaveBeenCalledWith("Waitlist: couldn't send the confirmation email", expect.any(Error));

    expect(
      await joinWaitlist(
        { email: "bo@example.com", collection: "floral", promoEmails: false },
        { ...deps, mailer: undefined },
      ),
    ).toEqual({ ok: true });
  });
});

describe("confirmationEmail", () => {
  test("thanks them for joining, replies go to the shop, and it's signed by Anna", () => {
    const email = confirmationEmail("ada@example.com", "Christmas Collection", false, shop, links);
    expect(email).toMatchObject({
      to: "ada@example.com",
      replyTo: "anna@example.com",
      subject: "You're on the waitlist for the Christmas Collection",
    });
    expect(email.text).toContain("joining the waitlist for the Christmas Collection at Anna Gry Ceramics");
    expect(email.text).toContain("If you didn't sign up");
    expect(email.text).toContain("Anna\nAnna Gry Ceramics\nhttps://annagryceramics.com");
    expect(email.text).not.toContain("news and offers");
  });

  test("mentions news and offers, and how to stop them, only if they asked", () => {
    expect(confirmationEmail("ada@example.com", "Floral Collection", true, shop, links).text).toContain(
      "You also asked to hear about news and offers",
    );
  });

  test("ends with an unsubscribe link, and has the headers for an email client's own Unsubscribe button", () => {
    const email = confirmationEmail("ada@example.com", "Floral Collection", false, shop, links);
    expect(email.text).toMatch(/Unsubscribe: https:\/\/shop\.test\/unsubscribe\?x$/);
    expect(email.headers).toEqual({
      "List-Unsubscribe": "<https://shop.test/api/unsubscribe?x>",
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });
});
