import type { Mailer } from "../../ports/mailer";
import { sendEmail } from "./send-email";

// Emails from the shop through Resend, all from the same sender
export function createResendMailer({ apiKey, from }: { apiKey: string; from: string }): Mailer {
  return {
    send: (email) => sendEmail(apiKey, { from, ...email }),
  };
}
