import type { Mailer, OutgoingEmail } from "../ports/mailer";
import type { WaitlistStore } from "../ports/waitlist";

export const EMAIL_MAX_LENGTH = 254; // The longest a valid email address can be

export type JoinWaitlistInput = { email: string; collection: string; promoEmails: boolean };

export type JoinWaitlistResult = { ok: true } | { ok: false; message: string };

// page: the link in the text. oneClick: where an email client's own
// Unsubscribe button posts to.
export type UnsubscribeLinks = { page: string; oneClick: string };

type Deps = {
  store: WaitlistStore;
  // The collection, if it has a waitlist (see hasWaitlist)
  findWaitlist: (collection: string) => Promise<{ name: string } | null>;
  // Sends the confirmation. Left out when email isn't set up: the signup is still saved.
  mailer?: Mailer;
  shop: { name: string; url: string; replyTo: string };
  // The email's unsubscribe links (see unsubscribe.ts)
  unsubscribeLinks: (email: string) => UnsubscribeLinks;
  now?: Date;
  logError?: (message: string, error: unknown) => void;
};

// The email confirming a new signup. Plain text, signed by Anna, like a note
// from the maker. Mentions promo emails only if they asked for them.
export function confirmationEmail(
  to: string,
  collectionName: string,
  promoEmails: boolean,
  shop: Deps["shop"],
  unsubscribe: UnsubscribeLinks,
): OutgoingEmail {
  const paragraphs = [
    "Hello,",
    `Thank you for joining the waitlist for the ${collectionName} at ${shop.name}. we'll email you as soon as new pieces are ready.`,
    ...(promoEmails ? ["You also asked to hear about news and offers, so we'll send you those too."] : []),
    "If you didn't sign up, or change your mind, you can unsubscribe at any time with the link below.",
    `Anna\n${shop.name}\n${shop.url}`,
    `Unsubscribe: ${unsubscribe.page}`,
  ];
  return {
    to,
    replyTo: shop.replyTo,
    subject: `You're on the waitlist for the ${collectionName}`,
    text: paragraphs.join("\n\n"),
    // Lets Gmail, Apple Mail and others show their own Unsubscribe button,
    // which unsubscribes in one click without opening the site
    headers: {
      "List-Unsubscribe": `<${unsubscribe.oneClick}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

// Checks the email and the collection, saves the signup, and emails a new
// signup to confirm it. Joining the same list again sends nothing, so the form
// can't be used to fill someone's inbox.
export async function joinWaitlist(input: JoinWaitlistInput, deps: Deps): Promise<JoinWaitlistResult> {
  const email = input.email.trim().toLowerCase();
  if (!email || email.length > EMAIL_MAX_LENGTH || !/^\S+@\S+\.\S+$/.test(email)) {
    return { ok: false, message: "Please enter a valid email address." };
  }
  const collection = await deps.findWaitlist(input.collection);
  if (!collection) return { ok: false, message: "Sorry, this waitlist isn't open." };

  const { added } = await deps.store.join({
    email,
    collection: input.collection,
    promoEmails: input.promoEmails,
    at: deps.now ?? new Date(),
  });

  // They're on the list either way, so a failed email isn't the customer's problem
  if (added && deps.mailer) {
    try {
      await deps.mailer.send(
        confirmationEmail(email, collection.name, input.promoEmails, deps.shop, deps.unsubscribeLinks(email)),
      );
    } catch (error) {
      (deps.logError ?? console.error)("Waitlist: couldn't send the confirmation email", error);
    }
  }
  return { ok: true };
}
