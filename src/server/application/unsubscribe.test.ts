import { describe, expect, test, vi } from "vitest";
import {
  isValidUnsubscribe,
  oneClickUnsubscribeUrl,
  unsubscribe,
  unsubscribeToken,
  unsubscribeUrl,
} from "./unsubscribe";

const secret = "test-secret";

describe("unsubscribe links", () => {
  test("a link's token is valid only for its own email and the server's secret", () => {
    const token = unsubscribeToken(secret, "ada@example.com");
    expect(isValidUnsubscribe(secret, "ada@example.com", token)).toBe(true);
    expect(isValidUnsubscribe(secret, " ADA@example.com", token)).toBe(true); // Same address
    expect(isValidUnsubscribe(secret, "bo@example.com", token)).toBe(false);
    expect(isValidUnsubscribe("other-secret", "ada@example.com", token)).toBe(false);
    expect(isValidUnsubscribe(secret, "ada@example.com", token.slice(1))).toBe(false);
  });

  test("the page link and the one-click link carry the email and token", () => {
    const page = new URL(unsubscribeUrl("https://annagryceramics.com", secret, "ada+shop@example.com"));
    expect(page.origin + page.pathname).toBe("https://annagryceramics.com/unsubscribe");
    expect(page.searchParams.get("email")).toBe("ada+shop@example.com");
    expect(page.searchParams.get("token")).toBe(unsubscribeToken(secret, "ada+shop@example.com"));

    const oneClick = new URL(oneClickUnsubscribeUrl("https://annagryceramics.com", secret, "ada@example.com"));
    expect(oneClick.pathname).toBe("/api/unsubscribe");
    expect(oneClick.searchParams.get("token")).toBe(unsubscribeToken(secret, "ada@example.com"));
  });
});

describe("unsubscribe", () => {
  test("a genuine link removes the email, lower-cased", async () => {
    const store = { remove: vi.fn(async () => {}) };
    expect(await unsubscribe({ store, secret }, "Ada@Example.com", unsubscribeToken(secret, "ada@example.com"))).toBe(
      true,
    );
    expect(store.remove).toHaveBeenCalledWith("ada@example.com");
  });

  test("a forged or incomplete link removes nothing", async () => {
    const store = { remove: vi.fn(async () => {}) };
    expect(await unsubscribe({ store, secret }, "bo@example.com", unsubscribeToken(secret, "ada@example.com"))).toBe(false);
    expect(await unsubscribe({ store, secret }, "ada@example.com", "")).toBe(false);
    expect(await unsubscribe({ store, secret }, "", "x")).toBe(false);
    expect(store.remove).not.toHaveBeenCalled();
  });
});
