import { describe, expect, test } from "vitest";
import type { CatalogueFiles } from "../domain/catalogue";
import {
  checkCollectionSave,
  checkProductDelete,
  checkProductSave,
  isSlug,
  moveInOrder,
  nextPieceSlug,
  parsePrice,
  slugify,
} from "./edit-catalogue";

const files: CatalogueFiles = {
  collections: [{ slug: "brushes", name: "Brushes", description: "" }],
  products: {
    brushes: [
      { slug: "small", name: "Small", price: 900, description: "", stock: 2 },
      { slug: "large", name: "Large", price: 900, description: "", stock: 1 },
      { slug: "pair", name: "Pair", price: 1600, description: "", options: { label: "Brush", count: 2, values: { Small: "small", Large: "large" } } },
      {
        slug: "star",
        name: "Star",
        price: 900,
        description: "",
        variants: [{ slug: "star-01", label: "No. 1", image: "/s.jpg", alt: "A star", stock: 1 }],
      },
    ],
  },
};

test("slugs, prices and piece numbers", () => {
  expect(slugify("Small Star Ornament")).toBe("small-star-ornament");
  expect(slugify("  Rose & Thistle Mug!! ")).toBe("rose-and-thistle-mug");
  expect(slugify("Crème Brûlée Dish")).toBe("creme-brulee-dish");
  expect(isSlug("rose-mug")).toBe(true);
  expect(isSlug("Rose mug")).toBe(false);
  expect(isSlug("-rose")).toBe(false);

  expect(parsePrice("£9.50")).toBe(950);
  expect(parsePrice("9.5")).toBe(950);
  expect(parsePrice("12")).toBe(1200);
  expect(parsePrice("1,200.00")).toBe(120000);
  expect(parsePrice("9.999")).toBeNull();
  expect(parsePrice("nine")).toBeNull();
  expect(parsePrice("-3")).toBeNull();

  expect(nextPieceSlug("star", ["star-01"])).toBe("star-02");
  expect(nextPieceSlug("star", [])).toBe("star-01");
});

describe("saving a product", () => {
  test("a good new product is fine", () => {
    expect(
      checkProductSave(files, "brushes", { slug: "medium", name: "Medium", price: 900, description: "", stock: 3 }, true),
    ).toEqual({ ok: true });
  });

  test("a new product can't take a slug already used by a product or a piece", () => {
    for (const slug of ["small", "star-01"]) {
      const result = checkProductSave(files, "brushes", { slug, name: "X", price: 1, description: "", stock: 1 }, true);
      expect(result).toMatchObject({ ok: false });
    }
  });

  test("editing keeps its own slug", () => {
    expect(checkProductSave(files, "brushes", { slug: "small", name: "Small!", price: 950, description: "", stock: 4 }, false)).toEqual({
      ok: true,
    });
  });

  test("lists what's wrong: name, address, collection, price, stock", () => {
    expect(checkProductSave(files, "nope", { slug: "Bad Slug", name: " ", description: "" }, true)).toEqual({
      ok: false,
      problems: [
        "Choose a collection.",
        "The product needs a name.",
        "The web address may only use lowercase letters, numbers and dashes.",
      ],
    });
    expect(checkProductSave(files, "brushes", { slug: "mug", name: "Mug", description: "" }, true)).toEqual({
      ok: false,
      problems: ["Mug: price must be whole pence above 0", "Mug: needs a stock of 0 or more, options or variants"],
    });
  });

  test("a piece's photo needs alt text", () => {
    const result = checkProductSave(
      files,
      "brushes",
      { slug: "star", name: "Star", price: 900, description: "", variants: [{ slug: "star-01", label: "No. 1", image: "/s.jpg", stock: 1 }] },
      false,
    );
    expect(result).toEqual({ ok: false, problems: ["Star, No. 1: the photo needs alt text"] });
  });
});

test("a product a set offers can't be deleted; others can", () => {
  expect(checkProductDelete(files, "small")).toMatchObject({ ok: false, problems: ['Pair: option "Small" needs a product with stock'] });
  expect(checkProductDelete(files, "star")).toEqual({ ok: true });
  expect(checkProductDelete(files, "pair")).toEqual({ ok: true });
});

test("moving a product or collection a place up or down", () => {
  expect(moveInOrder(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
  expect(moveInOrder(["a", "b", "c"], "b", 1)).toEqual(["a", "c", "b"]);
  expect(moveInOrder(["a", "b", "c"], "a", -1)).toEqual(["a", "b", "c"]); // Already first
  expect(moveInOrder(["a", "b", "c"], "c", 1)).toEqual(["a", "b", "c"]); // Already last
  expect(moveInOrder(["a", "b"], "x", 1)).toEqual(["a", "b"]);
});

test("collections need a name and a free address", () => {
  expect(checkCollectionSave(files, { slug: "mugs", name: "Mugs", description: "" }, true)).toEqual({ ok: true });
  expect(checkCollectionSave(files, { slug: "brushes", name: "Brushes", description: "" }, true)).toMatchObject({ ok: false });
  expect(checkCollectionSave(files, { slug: "brushes", name: "Brushes 2", description: "" }, false)).toEqual({ ok: true });
});
