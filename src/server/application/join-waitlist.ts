import type { WaitlistStore } from "../ports/waitlist";

export const EMAIL_MAX_LENGTH = 254; // The longest a valid email address can be

export type JoinWaitlistInput = { email: string; collection: string; promoEmails: boolean };

export type JoinWaitlistResult = { ok: true } | { ok: false; message: string };

type Deps = {
  store: WaitlistStore;
  // Whether this collection has a waitlist (see hasWaitlist)
  hasWaitlist: (collection: string) => Promise<boolean>;
  now?: Date;
};

// Checks the email and the collection, then saves the signup
export async function joinWaitlist(input: JoinWaitlistInput, deps: Deps): Promise<JoinWaitlistResult> {
  const email = input.email.trim().toLowerCase();
  if (!email || email.length > EMAIL_MAX_LENGTH || !/^\S+@\S+\.\S+$/.test(email)) {
    return { ok: false, message: "Please enter a valid email address." };
  }
  if (!(await deps.hasWaitlist(input.collection))) {
    return { ok: false, message: "Sorry, this waitlist isn't open." };
  }
  await deps.store.join({ email, collection: input.collection, promoEmails: input.promoEmails, at: deps.now ?? new Date() });
  return { ok: true };
}
