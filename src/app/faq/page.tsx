import type { Metadata } from "next";
import FaqHashOpener from "./FaqHashOpener";
import { FAQS, paragraphs } from "./faqs";

export const metadata: Metadata = { title: "FAQ" };

export default function FaqPage() {
  return (
    <>
      <h1>Frequently Asked Questions</h1>
      <div className="faq">
        {FAQS.map((faq) => (
          <details key={faq.id} id={faq.id}>
            <summary>{faq.q}</summary>
            <div className="faq__answer">
              {paragraphs(faq).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </details>
        ))}
      </div>
      <FaqHashOpener />
    </>
  );
}
