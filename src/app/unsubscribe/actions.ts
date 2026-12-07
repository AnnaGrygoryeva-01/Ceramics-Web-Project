"use server";

import { unsubscribe } from "@/server/application/unsubscribe";
import { getUnsubscribeSecret, getWaitlistStore } from "@/server/composition";

export type UnsubscribeState = { ok: boolean } | null;

// The Unsubscribe button on the page an email links to
export async function unsubscribeAction(_prev: UnsubscribeState, formData: FormData): Promise<UnsubscribeState> {
  try {
    const done = await unsubscribe(
      { store: getWaitlistStore(), secret: getUnsubscribeSecret() },
      String(formData.get("email") ?? ""),
      String(formData.get("token") ?? ""),
    );
    return { ok: done };
  } catch (error) {
    console.error("Unsubscribe: couldn't remove the email", error);
    return { ok: false };
  }
}
