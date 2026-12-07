import { expect, test } from "vitest";
import { createRateLimit } from "./rate-limit";

test("allows up to max attempts per key in the window, then again once it passes", () => {
  const limit = createRateLimit({ max: 2, windowMs: 1000 });
  expect([limit.allow("a", 0), limit.allow("a", 100), limit.allow("a", 200)]).toEqual([true, true, false]);
  expect(limit.allow("b", 200)).toBe(true); // Each key on its own
  expect(limit.allow("a", 1050)).toBe(true); // The first attempt has left the window
  expect(limit.allow("a", 1060)).toBe(false);
});
