import { FAQS, paragraphs } from "../faq/faqs";
import type { SitePage } from "@/lib/search";

// The site's own pages for search, besides the products: each FAQ question
// (opened on the FAQ page by its link), and the pages people look for
export const SITE_PAGES: SitePage[] = [
  ...FAQS.map((faq) => {
    const [first, ...rest] = paragraphs(faq);
    return {
      title: faq.q,
      href: `/faq#${faq.id}`,
      summary: first,
      text: [...rest, "faq", faq.keywords].join(" "),
    };
  }),
  {
    title: "About Me",
    href: "/about",
    summary: "Who makes the pieces, and how: hand-painted Petrykivka ceramics from a ceramicist from Ukraine.",
    text: "about anna story maker ceramicist potter stoneware wheel folk art unesco",
  },
  {
    title: "Contact",
    href: "/contact",
    summary: "Questions about an order, a piece, or a custom request? Send us a message.",
    text: "contact email message get in touch help question custom order",
  },
  {
    title: "Privacy",
    href: "/privacy",
    summary: "How we use your details, such as your email address.",
    text: "privacy policy data personal information cookies email newsletter unsubscribe gdpr",
  },
  {
    title: "Shop All",
    href: "/shop/all",
    summary: "Everything we make, from every collection.",
    text: "shop all products everything ceramics buy",
  },
];
