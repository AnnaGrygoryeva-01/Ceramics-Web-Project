import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/lib/contact";
import ContactForm from "./ContactForm";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="contact-page">
      <h1>Contact</h1>
      <p>
        Questions about an order, a piece, or a custom request? Send a message below, or email us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
      <ContactForm />
    </div>
  );
}
