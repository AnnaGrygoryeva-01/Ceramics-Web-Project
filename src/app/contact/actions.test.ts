import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { sendMessage } from "./actions";
import { HONEYPOT, MAX_LENGTH } from "./limits";

const SENT = { ok: true, message: "Thanks! Your message has been sent." };

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries({ name: "Anna", email: "anna@example.com", message: "Hello", ...fields })) {
    data.set(name, value);
  }
  return data;
}

const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  vi.stubEnv("CONTACT_FROM", "");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: "email_1" }), { status: 200 }));
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const NOT_SENT = {
  ok: false,
  message: "Sorry, your message couldn't be sent. Please try again, or email us at annagryceramics@gmail.com.",
};

describe("sendMessage", () => {
  test("emails the message to the shop, with the sender to reply to", async () => {
    expect(await sendMessage(null, form({}))).toEqual(SENT);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers).toMatchObject({ Authorization: "Bearer re_test_key" });
    expect(JSON.parse(init.body)).toEqual({
      from: "Anna Gry Ceramics website <onboarding@resend.dev>",
      to: ["annagryceramics@gmail.com"],
      reply_to: "anna@example.com",
      subject: "Message from Anna via the website",
      text: "Hello\n\n—\nAnna <anna@example.com>",
    });
  });

  test("sends from the shop's own address once it's set", async () => {
    vi.stubEnv("CONTACT_FROM", "Anna Gry Ceramics <hello@annagryceramics.com>");
    await sendMessage(null, form({}));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).from).toBe("Anna Gry Ceramics <hello@annagryceramics.com>");
  });

  test("says so, keeping the form, when Resend refuses the email", async () => {
    fetchMock.mockResolvedValue(new Response('{"message":"Invalid API key"}', { status: 401 }));
    expect(await sendMessage(null, form({}))).toEqual(NOT_SENT);
  });

  test("says so when Resend can't be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect(await sendMessage(null, form({}))).toEqual(NOT_SENT);
  });

  test("says so when Resend isn't set up", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect(await sendMessage(null, form({}))).toEqual(NOT_SENT);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("pretends to send when the honeypot is filled in", async () => {
    expect(await sendMessage(null, form({ [HONEYPOT]: "spam.example", email: "" }))).toEqual(SENT);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each(["name", "email", "message"])("needs a %s", async (field) => {
    expect(await sendMessage(null, form({ [field]: "   " }))).toEqual({
      ok: false,
      message: "Please fill in all fields.",
    });
  });

  test.each(["anna", "anna@example", "an na@example.com", "@example.com"])("rejects the email %s", async (email) => {
    expect(await sendMessage(null, form({ email }))).toEqual({
      ok: false,
      message: "Please enter a valid email address.",
    });
  });

  test("rejects values over the length limits", async () => {
    expect(await sendMessage(null, form({ name: "a".repeat(MAX_LENGTH.name + 1) }))).toMatchObject({ ok: false });
    expect(
      await sendMessage(null, form({ email: `${"a".repeat(MAX_LENGTH.email)}@example.com` })),
    ).toMatchObject({ ok: false });
    expect(await sendMessage(null, form({ message: "a".repeat(MAX_LENGTH.message + 1) }))).toEqual({
      ok: false,
      message: "Please keep your message under 5,000 characters.",
    });
  });

  test("tidies up spacing before checking and sending", async () => {
    await sendMessage(
      null,
      form({
        name: "  Anna \t  Grygoryeva ",
        email: " anna@example.com ",
        message: "  Hi   there,  \r\n\r\n\r\n\r\nBye\t \n",
      }),
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      reply_to: "anna@example.com",
      subject: "Message from Anna Grygoryeva via the website",
      text: "Hi there,\n\nBye\n\n—\nAnna Grygoryeva <anna@example.com>",
    });
  });

  test("spaces don't count towards the length limit", async () => {
    const message = "a".repeat(MAX_LENGTH.message - 1) + "     ";
    expect(await sendMessage(null, form({ message }))).toEqual(SENT);
  });
});
