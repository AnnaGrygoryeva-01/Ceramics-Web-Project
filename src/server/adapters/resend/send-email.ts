export type Email = {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  headers?: Record<string, string>;
};

// Sends one email through Resend's API (https://resend.com/docs/api-reference/emails/send-email).
// Throws if Resend doesn't accept it.
export async function sendEmail(apiKey: string, { from, to, replyTo, subject, text, headers }: Email) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], reply_to: replyTo, subject, text, headers }),
  });
  if (!response.ok) throw new Error(`Resend refused the email (${response.status}): ${await response.text()}`);
}
