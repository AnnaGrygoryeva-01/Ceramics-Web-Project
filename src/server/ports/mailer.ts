export type OutgoingEmail = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
  headers?: Record<string, string>; // e.g. List-Unsubscribe
};

// Sends an email from the shop. Throws if it couldn't be sent.
export interface Mailer {
  send(email: OutgoingEmail): Promise<void>;
}
