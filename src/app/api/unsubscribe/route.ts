import { unsubscribe } from "@/server/application/unsubscribe";
import { getUnsubscribeSecret, getWaitlistStore } from "@/server/composition";

// One-click unsubscribe (RFC 8058): the Unsubscribe button Gmail, Apple Mail and
// others show next to the sender posts here, with the link from the email's
// List-Unsubscribe header. Only POST, so merely opening the link changes nothing.
export async function POST(request: Request) {
  const params = new URL(request.url).searchParams;
  const done = await unsubscribe(
    { store: getWaitlistStore(), secret: getUnsubscribeSecret() },
    params.get("email") ?? "",
    params.get("token") ?? "",
  );
  return done ? new Response("Unsubscribed", { status: 200 }) : new Response("Invalid link", { status: 400 });
}
