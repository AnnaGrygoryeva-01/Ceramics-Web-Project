import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = { title: "Privacy" };

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

// What the shop does with personal data, as UK GDPR asks. Keep it in step with
// the code: what checkout and the contact form collect, and who it goes to.
export default function PrivacyPage() {
  return (
    <div className="text-page">
      <h1>Privacy</h1>
      <p>Last updated: 7 December 2026</p>

      <p>
        This shop is run by Anna Grygoryeva, a ceramicist based in the UK (&ldquo;we&rdquo; on this page). This page
        explains what personal information we collect when you use this website, why, who we share it with, and your
        rights. If you have any questions, email us at {mail} or use the <Link href="/contact">contact page</Link>.
      </p>

      <h2>What we collect</h2>
      <p>
        <strong>When you buy something:</strong> your name, email address and delivery address, what you ordered and
        what you paid. You enter these in the secure payment form at checkout.
      </p>
      <p>
        <strong>When you pay:</strong> your card or other payment details go straight to Stripe, our payment provider. We
        never see or store your full card number.
      </p>
      <p>
        <strong>When you send a message:</strong> your name, email address and your message.
      </p>
      <p>
        <strong>When you join a waitlist:</strong> your email address, which collection you&rsquo;re waiting for, and
        whether you ticked the box to also get news and offers.
      </p>
      <p>
        We don&rsquo;t ask for more than we need, we don&rsquo;t create accounts, and we don&rsquo;t use analytics or
        advertising trackers.
      </p>

      <h2>Why we use it</h2>
      <p>
        To take payment for your order, pack it, post it to you, send you updates about it (such as a tracking link),
        and deal with any problem, return or refund. This is needed to carry out our contract when you buy from us.
      </p>
      <p>
        To reply to your messages. This is in our legitimate interest in answering the people who contact us.
      </p>
      <p>
        To keep records of sales, which the law requires for tax and accounting.
      </p>
      <p>
        To email you when new pieces in a collection you&rsquo;re waiting for are ready, because you asked us to by
        joining its waitlist.
      </p>
      <p>
        To send you news and offers, only if you ticked the box for them. This is based on your consent, which you can
        withdraw at any time with the unsubscribe link in our waitlist and news emails, or by contacting us, and
        we&rsquo;ll stop.
      </p>
      <p>We never sell your information.</p>

      <h2>Who we share it with</h2>
      <p>Only the companies that help us run the shop, and only what they need:</p>
      <ul>
        <li>
          <strong>Stripe</strong> processes payments and sends your receipt. It also uses your details to prevent
          fraud. Stripe&rsquo;s own privacy policy is at stripe.com/gb/privacy.
        </li>
        <li>
          <strong>Royal Mail</strong> delivers your order and emails you a tracking link, so it receives your name,
          delivery address and email address.
        </li>
        <li>
          <strong>DigitalOcean</strong> hosts this website in London, and <strong>Turso</strong> stores order records
          and waitlist emails in a database in Ireland.
        </li>
      </ul>
      <p>
        Some of these companies may handle data outside the UK. When they do, they use safeguards approved under UK
        data protection law, such as the UK International Data Transfer Agreement.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Order records are kept for 6 years after the end of the tax year of the sale, as HMRC requires. Messages are
        deleted once they&rsquo;ve been dealt with, and no later than 12 months after our last reply, unless they
        relate to an order. Waitlist emails are kept until the pieces you&rsquo;re waiting for are ready and
        we&rsquo;ve let you know, or until you unsubscribe or ask us to remove you. If you agreed to news and
        offers, your email is kept for those until you unsubscribe. Unsubscribing deletes your email address from
        all our lists straight away.
      </p>

      <h2>Cookies and your browser</h2>
      <p>
        The site remembers what&rsquo;s in your cart and whether you chose the light or dark theme. These are kept in
        your own browser, never sent to us, and you can clear them at any time in your browser&rsquo;s settings.
      </p>
      <p>
        The payment form at checkout comes from Stripe, which sets cookies to keep payments secure and prevent fraud.
        These are needed for paying, so they don&rsquo;t need your consent. The site uses no other cookies.
      </p>

      <h2>Your rights</h2>
      <p>You can ask us to:</p>
      <ul>
        <li>give you a copy of the personal information we hold about you</li>
        <li>correct anything that&rsquo;s wrong</li>
        <li>delete your information, unless we have to keep it, for example for tax records</li>
        <li>stop or limit using your information</li>
      </ul>
      <p>
        Just email us at {mail} or use the <Link href="/contact">contact page</Link>.
      </p>
      <p>
        If you&rsquo;re unhappy with how we&rsquo;ve handled your information, you can complain to the Information
        Commissioner&rsquo;s Office (ICO) at ico.org.uk or on 0303 123 1113. We&rsquo;d appreciate the chance to put
        things right first.
      </p>
    </div>
  );
}
