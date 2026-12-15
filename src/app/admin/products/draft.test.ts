import { describe, expect, test } from "vitest";
import { STANDARD_DETAILS, type ProductFileEntry } from "@/server/domain/catalogue";
import { draftToEntry, emptyDraft, entryToDraft } from "./draft";

const roundTrips: [string, ProductFileEntry][] = [
  ["a plain product", { slug: "jug", name: "Jug", price: 3000, description: "Blue", size: "10 cm", image: "/j.jpg", alt: "A jug", stock: 2 }],
  [
    "a product with more photos",
    {
      slug: "vase",
      name: "Vase",
      price: 5000,
      description: "",
      image: "/v.jpg",
      alt: "A vase",
      photos: [
        { image: "/v2.jpg", alt: "The back" },
        { image: "/v3.jpg", alt: "In a window" },
      ],
      stock: 1,
    },
  ],
  ["a set", { slug: "pair", name: "Pair", price: 1600, description: "", options: { label: "Brush", count: 2, values: { Small: "small" } } }],
  [
    "pieces with their own prices",
    {
      slug: "bow",
      name: "Bow",
      description: "",
      variants: [
        { slug: "bow-01", label: "No. 1", price: 2200, size: "6 cm", image: "/b1.jpg", alt: "Bow one", stock: 1 },
        { slug: "bow-02", label: "No. 2", price: 2000, image: "/b2.jpg", alt: "Bow two", stock: 0 },
      ],
    },
  ],
  ["pieces sharing the product's price", { slug: "star", name: "Star", price: 900, description: "", variants: [{ slug: "star-01", label: "No. 1", stock: 1 }] }],
];

const details = { material: "Porcelain", technique: ["Wheel-thrown", "Hand-painted"], finish: "Matte glaze" };

describe("the admin form's drafts", () => {
  test.each(roundTrips)("%s comes back unchanged after editing", (_, saved) => {
    const entry = { ...saved, details };
    expect(draftToEntry(entryToDraft("c", entry))).toEqual({ entry, problems: [] });
  });

  test("typed prices and stock become pence and numbers", () => {
    const draft = { ...emptyDraft("c"), slug: "mug", name: " Mug ", price: "£12.5", stock: "3" };
    expect(draftToEntry(draft).entry).toEqual({ slug: "mug", name: "Mug", description: "", price: 1250, stock: 3, details: STANDARD_DETAILS });
  });

  test("details: the usual ones to start with, none for the brushes, and empty when nothing is chosen", () => {
    const jug = roundTrips[0][1];
    expect(entryToDraft("c", jug)).toMatchObject({ material: "Stoneware", technique: ["Hand-built", "Hand-painted"], finish: "Clear glossy glaze" });
    expect(entryToDraft("brushes", jug)).toMatchObject({ material: "", technique: [], finish: "" });
    const none = { ...entryToDraft("c", jug), material: "", technique: [], finish: "" };
    expect(draftToEntry(none).entry.details).toEqual({});
  });

  test("empty photo slots are dropped", () => {
    const draft = { ...emptyDraft("c"), slug: "mug", name: "Mug", price: "12", photos: [{ image: "", alt: "" }, { image: "/m.jpg", alt: " Side " }] };
    expect(draftToEntry(draft).entry.photos).toEqual([{ image: "/m.jpg", alt: "Side" }]);
    expect(draftToEntry({ ...draft, photos: [{ image: "", alt: "" }] }).entry).not.toHaveProperty("photos");
  });

  test("says what's wrong with what was typed", () => {
    expect(draftToEntry({ ...emptyDraft("c"), price: "twelve", stock: "-1" }).problems).toEqual([
      "Price: enter a price like 9.50.",
      "Stock: stock must be a whole number, 0 or more.",
    ]);
    const pieces = { ...emptyDraft("c"), kind: "pieces" as const, pieces: [{ slug: "x-01", label: "", price: "", size: "", image: "", alt: "", stock: "1" }] };
    expect(draftToEntry(pieces).problems).toEqual(['Piece 1: give it a label, such as "No. 1".', "Price: enter a price like 9.50."]);
    expect(draftToEntry({ ...emptyDraft("c"), kind: "set", price: "16", set: { label: "", count: "1", values: {} } }).problems).toEqual([
      "A set needs at least 2 picks.",
      "Choose which products the set can be made from.",
    ]);
  });
});
