import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { catalogueFiles } from "@/data/catalogue";
import { createTestDb } from "@/test/test-db";
import type { CatalogueFiles, ProductFileEntry } from "../../domain/catalogue";
import { createJsonCatalogueReader } from "../json/catalogue-reader";
import { createCatalogueStore, createMediaStore } from "./catalogue-store";

let testDb: Awaited<ReturnType<typeof createTestDb>>;
let store: ReturnType<typeof createCatalogueStore>;

beforeEach(async () => {
  testDb = await createTestDb();
  store = createCatalogueStore(testDb.db);
});
afterEach(() => testDb.cleanup());

const small: CatalogueFiles = {
  collections: [
    { slug: "kitchen", name: "Kitchen", description: "Pots", image: "/kitchen.jpg" },
    { slug: "xmas", name: "Christmas", description: "Baubles", waitlist: true },
    { slug: "garden", name: "Garden", description: "Soon", comingSoon: true },
  ],
  products: {
    kitchen: [
      {
        slug: "jug",
        name: "Jug",
        price: 3000,
        description: "",
        image: "/jug.jpg",
        alt: "A jug",
        photos: [
          { image: "/jug-side.jpg", alt: "The jug from the side" },
          { image: "/media/0123456789abcdef0123456789abcdef.jpg", alt: "The jug in use" },
        ],
        stock: 2,
        details: { material: "Stoneware", technique: ["Wheel-thrown", "Hand-painted"], finish: "Matte glaze" },
      },
      { slug: "pair", name: "Pair", price: 5000, description: "", options: { label: "Jug", count: 2, values: { Big: "jug" } } },
    ],
    xmas: [
      {
        slug: "star",
        name: "Star",
        description: "",
        size: "4 cm",
        variants: [
          { slug: "star-01", label: "No. 1", price: 900, image: "/s1.jpg", alt: "Red star", stock: 1 },
          { slug: "star-02", label: "No. 2", price: 1100, stock: 0 },
        ],
      },
    ],
    garden: [],
  },
};

describe("the catalogue in the database", () => {
  test("imported files come back exactly as they were", async () => {
    await store.importFiles(small);
    expect(await store.load()).toEqual(small);
  });

  test("the shop's real files survive the move unchanged", async () => {
    await store.importFiles(catalogueFiles);
    const loaded = await store.load();
    expect(loaded).toEqual(catalogueFiles);
    // And the shop sees the same products from either
    const fromFiles = await createJsonCatalogueReader(catalogueFiles).listProducts({ includeHidden: true });
    expect(await createJsonCatalogueReader(loaded).listProducts({ includeHidden: true })).toEqual(fromFiles);
  });

  test("won't import over an existing catalogue", async () => {
    await store.importFiles(small);
    await expect(store.importFiles(small)).rejects.toThrow("isn't empty");
  });

  test("saving updates a product in place, replacing its pieces", async () => {
    await store.importFiles(small);
    const star: ProductFileEntry = {
      slug: "star",
      name: "Big Star",
      price: 1500,
      description: "Now bigger",
      variants: [{ slug: "star-03", label: "No. 3", image: "/s3.jpg", alt: "Blue star", stock: 2 }],
    };
    await store.saveProduct("xmas", star);
    const { products } = await store.load();
    expect(products.xmas).toEqual([star]);
  });

  test("a new product goes at the end of its collection; a moved one at the end of the new one", async () => {
    await store.importFiles(small);
    const mug: ProductFileEntry = { slug: "mug", name: "Mug", price: 1200, description: "", stock: 5 };
    await store.saveProduct("kitchen", mug);
    expect((await store.load()).products.kitchen.map((p) => p.slug)).toEqual(["jug", "pair", "mug"]);

    await store.saveProduct("xmas", { ...mug, name: "Festive Mug" });
    const { products } = await store.load();
    expect(products.kitchen.map((p) => p.slug)).toEqual(["jug", "pair"]);
    expect(products.xmas.map((p) => p.slug)).toEqual(["star", "mug"]);
  });

  test("deleting a product removes it and its pieces", async () => {
    await store.importFiles(small);
    await store.deleteProduct("star");
    const { products } = await store.load();
    expect(products.xmas).toEqual([]);
    await store.saveProduct("xmas", { slug: "star-01", name: "Reused slug", price: 100, description: "", stock: 1 });
  });

  test("reordering a collection's products, and the collections", async () => {
    await store.importFiles(small);
    await store.reorderProducts("kitchen", ["pair", "jug"]);
    await store.reorderCollections(["garden", "kitchen", "xmas"]);
    const { collections, products } = await store.load();
    expect(products.kitchen.map((p) => p.slug)).toEqual(["pair", "jug"]);
    expect(collections.map((c) => c.slug)).toEqual(["garden", "kitchen", "xmas"]);
  });

  test("reordering only touches products of that collection", async () => {
    await store.importFiles(small);
    await store.reorderProducts("kitchen", ["star", "pair", "jug"]); // star is in xmas
    expect((await store.load()).products.xmas.map((p) => p.slug)).toEqual(["star"]);
  });

  test("saving a collection updates it in place, or adds it at the end", async () => {
    await store.importFiles(small);
    await store.saveCollection({ slug: "xmas", name: "Christmas!", description: "New", comingSoon: true });
    await store.saveCollection({ slug: "cups", name: "Cups", description: "" });
    const { collections, products } = await store.load();
    expect(collections.map((c) => c.slug)).toEqual(["kitchen", "xmas", "garden", "cups"]);
    expect(collections[1]).toEqual({ slug: "xmas", name: "Christmas!", description: "New", comingSoon: true });
    expect(products.cups).toEqual([]);
  });
});

test("photos are kept and returned byte for byte", async () => {
  const photos = createMediaStore(testDb.db);
  const data = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  await photos.save("abc", { contentType: "image/jpeg", data }, new Date());
  expect(await photos.get("abc")).toEqual({ contentType: "image/jpeg", data });
  expect(await photos.get("nope")).toBeNull();
});
