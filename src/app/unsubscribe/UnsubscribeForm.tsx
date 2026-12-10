"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CONTACT_EMAIL } from "@/lib/contact";
import { unsubscribeAction } from "./actions";

// A button rather than unsubscribing when the page opens: some email services
// open every link in an email to check it, which would unsubscribe people by accident
export default function UnsubscribeForm({ email, token }: { email: string; token: string }) {
  const [state, formAction, pending] = useActionState(unsubscribeAction, null);

  if (state?.ok) {
    return (
      <p role="status">
        Done. <strong>{email}</strong> won&rsquo;t get any more emails from us. If you change your mind, you can join a
        waitlist again from the <Link href="/shop">shop</Link>.
      </p>
    );
  }

  return (
    <form action={formAction} className="unsubscribe__form">
      <p>
        Unsubscribe <strong>{email}</strong>? You&rsquo;ll be taken off every waitlist and won&rsquo;t get news and
        offers.
      </p>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="token" value={token} />
      {state && !state.ok && (
        <p className="contact-form__error" role="alert">
          Sorry, that didn&rsquo;t work. Please try again, or email us at {CONTACT_EMAIL} and we&rsquo;ll remove you.
        </p>
      )}
      <button type="submit" className="button" disabled={pending}>
        {pending ? "Unsubscribing…" : "Unsubscribe"}
      </button>
    </form>
  );
}
