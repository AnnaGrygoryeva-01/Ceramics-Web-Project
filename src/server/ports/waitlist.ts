export type WaitlistEntry = {
  email: string; // Lower-cased
  collection: string; // Collection slug
  promoEmails: boolean; // Also agreed to promo emails
  at: Date;
};

export interface WaitlistStore {
  // Adds the email to the collection's waitlist. Already on it: only a newly
  // ticked promo choice is saved, and unticked never withdraws an earlier yes.
  // added says whether this was a new signup rather than a repeat.
  join(entry: WaitlistEntry): Promise<{ added: boolean }>;
  // Takes the email off every waitlist (an unsubscribe), promo consent included
  remove(email: string): Promise<void>;
}
