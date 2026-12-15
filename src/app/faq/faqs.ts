import { CONTACT_EMAIL } from "@/lib/contact";
import { formatPrice } from "@/lib/products";
import { FREE_SHIPPING_FROM, STANDARD_SHIPPING } from "@/lib/shipping";

// keywords: other words people might search for, e.g. "shipping" for delivery
export type Faq = { q: string; a: string | string[]; id: string; keywords?: string };

// Each answer as a list of paragraphs
export const paragraphs = (faq: Faq) => (Array.isArray(faq.a) ? faq.a : [faq.a]);

// The FAQ page's questions, also searched by the search page. Each has an id,
// so /faq#id opens it. An answer is one paragraph, or several. Delivery prices come from
// src/data/shipping.json, so they match checkout.
export const FAQS: Faq[] = [
  {
    q: "Are your pieces food safe?",
    id: "food-safe",
    keywords: "glaze safety craquelure",
    a: "Yes. All functional pieces are glazed with lead-free and food-safe glazes. Over time, some pieces may develop craquelure, a web of very fine crackle lines in the glaze. This is a natural part of how handmade ceramics age and gives each piece its own character. To keep your piece looking its best, we recommend washing it by hand and avoiding sudden changes in temperature.",
  },
  {
    q: "Are they dishwasher and microwave safe?",
    id: "dishwasher",
    a: "Mugs, bowls and plates can go in the dishwasher and microwave, but we recommend washing them by hand and avoiding sudden changes in temperature, such as going straight from the fridge into the microwave. This will keep them looking their best for longer.",
  },
  {
    q: "Will my piece look exactly like the photo?",
    id: "variations",
    a: "Every piece is made by hand, so small variations in shape, size and glaze are part of the charm. No two are identical.",
  },
  {
    q: "How much is delivery?",
    id: "delivery",
    keywords: "shipping postage cost price", // Linked from the footer
    a: [
      `UK delivery is ${formatPrice(STANDARD_SHIPPING)}, and free on orders of ${formatPrice(FREE_SHIPPING_FROM)} or more.`,
      "We deliver anywhere in the UK, but not to Jersey, Guernsey or the Isle of Man at the moment.",
    ],
  },
  {
    q: "How long does delivery take?",
    id: "delivery-time",
    keywords: "shipping dispatch tracking how long",
    a: [
      "Dispatch: orders are packed and posted within 1–3 working days (Mon–Fri). Every piece is carefully wrapped to arrive safely.",
      "Delivery: sent by Royal Mail Tracked 48, which aims to deliver in 2–3 working days after dispatch. You’ll receive a tracking link by email.",
      "So please allow around 3–6 working days in total. Remote areas may take a little longer.",
    ],
  },
  {
    q: "What if my order arrives broken?",
    id: "broken",
    keywords: "damaged faulty",
    a: "We’re so sorry if that happens! Please email us a photo of the damaged piece and its packaging as soon as you can, ideally within 7 days, and keep the packaging until we’ve sorted it out. We’ll send a replacement or a full refund, whichever you prefer.",
  },
  {
    q: "Can I return my order?",
    id: "returns",
    keywords: "return exchange cancel", // Linked from the footer
    a: [
      `Yes. If you change your mind, you can cancel your order within 14 days of receiving it. Just email us at ${CONTACT_EMAIL} or use the contact page to let us know, and then send the piece back within 14 days.`,
      "Custom orders made to your request can’t be returned unless they arrive damaged or faulty.",
    ],
  },
  {
    q: "How do I send something back?",
    id: "sending-back",
    a: [
      "Please pack your piece as carefully as it arrived, ideally in the original packaging, and send it with a tracked service. The cost of return postage is yours to cover.",
      "Please make sure it’s unused and in the same condition you received it, so it can find a new home.",
    ],
  },
  {
    q: "When will I get my refund?",
    id: "refunds",
    keywords: "refund money back",
    a: "Within 14 days of receiving your return, back to your original payment method. If you return your whole order, we’ll also refund the original delivery cost.",
  },
  {
    q: "Do you take custom orders?",
    id: "custom-orders",
    keywords: "commission personalised",
    a: "Sometimes! Send us a message through the contact page with what you have in mind.",
  },
];
