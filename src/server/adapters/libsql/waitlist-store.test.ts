import { afterEach, beforeEach, expect, test } from "vitest";
import { createTestDb } from "@/test/test-db";
import { waitlist } from "./schema";
import { createWaitlistStore } from "./waitlist-store";

let testDb: Awaited<ReturnType<typeof createTestDb>>;
let store: ReturnType<typeof createWaitlistStore>;

beforeEach(async () => {
  testDb = await createTestDb();
  store = createWaitlistStore(testDb.db);
});
afterEach(() => testDb.cleanup());

const rows = () => testDb.db.select().from(waitlist).orderBy(waitlist.collection);
const monday = new Date("2026-12-07T10:00:00Z");
const tuesday = new Date("2026-12-08T10:00:00Z");

test("saves the email for the collection, with the promo choice", async () => {
  await store.join({ email: "ada@example.com", collection: "floral", promoEmails: false, at: monday });
  await store.join({ email: "bo@example.com", collection: "floral", promoEmails: true, at: monday });

  expect(await rows()).toEqual([
    { email: "ada@example.com", collection: "floral", promoEmails: false, promoConsentAt: null, createdAt: monday },
    { email: "bo@example.com", collection: "floral", promoEmails: true, promoConsentAt: monday, createdAt: monday },
  ]);
});

test("one row per email and collection: joining again keeps the first signup", async () => {
  await store.join({ email: "ada@example.com", collection: "floral", promoEmails: false, at: monday });
  await store.join({ email: "ada@example.com", collection: "floral", promoEmails: false, at: tuesday });
  await store.join({ email: "ada@example.com", collection: "christmas", promoEmails: false, at: tuesday });

  expect((await rows()).map((r) => [r.collection, r.createdAt])).toEqual([
    ["christmas", tuesday],
    ["floral", monday],
  ]);
});

test("says whether it was a new signup, with or without the tick", async () => {
  expect(await store.join({ email: "ada@example.com", collection: "floral", promoEmails: false, at: monday })).toEqual({ added: true });
  expect(await store.join({ email: "ada@example.com", collection: "floral", promoEmails: false, at: tuesday })).toEqual({ added: false });
  expect(await store.join({ email: "ada@example.com", collection: "floral", promoEmails: true, at: tuesday })).toEqual({ added: false });
  expect(await store.join({ email: "bo@example.com", collection: "floral", promoEmails: true, at: tuesday })).toEqual({ added: true });
});

test("joining again with the tick adds promo consent; without it never withdraws it", async () => {
  await store.join({ email: "ada@example.com", collection: "floral", promoEmails: false, at: monday });
  await store.join({ email: "ada@example.com", collection: "floral", promoEmails: true, at: tuesday });
  expect(await rows()).toMatchObject([{ promoEmails: true, promoConsentAt: tuesday, createdAt: monday }]);

  await store.join({ email: "ada@example.com", collection: "floral", promoEmails: false, at: tuesday });
  await store.join({ email: "ada@example.com", collection: "floral", promoEmails: true, at: new Date("2026-12-09") });
  // Still agreed, from when they first did
  expect(await rows()).toMatchObject([{ promoEmails: true, promoConsentAt: tuesday }]);
});

test("remove takes the email off every waitlist, and leaves everyone else", async () => {
  await store.join({ email: "ada@example.com", collection: "floral", promoEmails: true, at: monday });
  await store.join({ email: "ada@example.com", collection: "christmas", promoEmails: false, at: monday });
  await store.join({ email: "bo@example.com", collection: "floral", promoEmails: false, at: monday });

  await store.remove("ada@example.com");
  await store.remove("ada@example.com"); // Twice is fine
  expect((await rows()).map((r) => r.email)).toEqual(["bo@example.com"]);
});
