"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { HONEYPOT } from "@/app/contact/limits";
import { joinWaitlistAction } from "@/app/shop/[collection]/waitlist-actions";
import { STARTED_FIELD } from "@/app/shop/[collection]/waitlist-limits";
import { EMAIL_MAX_LENGTH } from "@/server/application/join-waitlist";

type Props = {
  collection: string; // Slug of the collection whose waitlist this is
  heading?: string; // e.g. "More products coming soon", above the form
};

// An email to hear when a collection's pieces are ready, plus an optional tick
// for promo emails (unticked unless the customer ticks it)
export default function WaitlistForm({ collection, heading }: Props) {
  const [state, formAction, pending] = useActionState(joinWaitlistAction, null);
  // When the form appeared, so the server can tell a bot that sends it at once
  // from a person typing (see waitlist-actions.ts)
  const started = useRef(0);
  useEffect(() => {
    started.current = Date.now();
  }, []);
  // Adds the start time as the form is sent. Not a hidden field, which React
  // empties when it resets the form after a failed attempt.
  function send(formData: FormData) {
    formData.set(STARTED_FIELD, String(started.current));
    return formAction(formData);
  }

  return (
    <section
      className="waitlist"
      aria-labelledby={heading ? "waitlist-heading" : undefined}
      aria-label={heading ? undefined : "Waitlist"}
    >
      {heading && <h2 id="waitlist-heading">{heading}</h2>}
      {state?.ok ? (
        <p className="waitlist__joined" role="status">
          {state.message}
        </p>
      ) : (
        <form action={send} className="waitlist__form">
          <p className="waitlist__intro">
            Join the waitlist and we&rsquo;ll email you when new pieces are ready.
          </p>
          <input type="hidden" name="collection" value={collection} />
          <div className="waitlist__row">
            <div className="field">
              <label htmlFor="waitlist-email">Email</label>
              <input
                id="waitlist-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={EMAIL_MAX_LENGTH}
                required
              />
            </div>
            <button type="submit" className="button" disabled={pending}>
              {pending ? "Joining…" : "Join the waitlist"}
            </button>
          </div>
          <label className="waitlist__promo">
            <input type="checkbox" name="promo" />
            Also send me news and offers by email. You can unsubscribe at any time.
          </label>
          <p className="waitlist__privacy">
            How we use your email is explained on the <Link href="/privacy">privacy page</Link>.
          </p>
          {/* Honeypot: off-screen and skipped by the keyboard and screen readers, so
              only bots fill it in (see waitlist-actions.ts) */}
          <div className="contact-form__trap" aria-hidden="true">
            <label htmlFor={`waitlist-${HONEYPOT}`}>Leave this empty</label>
            <input id={`waitlist-${HONEYPOT}`} name={HONEYPOT} tabIndex={-1} autoComplete="off" />
          </div>
          {state && !state.ok && (
            <p className="contact-form__error" role="alert">
              {state.message}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
