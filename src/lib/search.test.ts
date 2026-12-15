import { describe, expect, test } from "vitest";
import { fixtureCollections, fixtureProducts } from "@/test/fixtures";
import { searchPages, searchProducts, searchWords } from "./search";

const names = (query: string) => searchProducts(query, fixtureProducts, fixtureCollections).map((p) => p.name);

describe("searchProducts", () => {
  test("finds products by name, ignoring case and extra spaces", () => {
    expect(names("  VASE ")).toEqual(["Vase"]);
  });

  test("every word has to match", () => {
    expect(names("small brush")).toEqual(["Small Brush"]);
    expect(names("brush")).toEqual(["Small Brush", "Medium Brush", "Large Brush", "Brush Set"]);
  });

  test("matches the collection's name", () => {
    expect(names("floral")).toEqual(["Vase", "Bowl", "Mug", "Bauble"]);
  });

  test("searches descriptions only when no name matches", () => {
    const products = [
      { slug: "star", collection: "floral", name: "Star", price: 900, stock: 1, description: "Painted with a fine brush" },
      { slug: "leaf", collection: "floral", name: "Leaf", price: 900, stock: 1, description: "Blue leaves" },
      { slug: "brush", collection: "brushes", name: "Brush", price: 900, stock: 1, description: "" },
    ];
    const found = (query: string) => searchProducts(query, products, fixtureCollections).map((p) => p.name);
    expect(found("brush")).toEqual(["Brush"]);
    expect(found("leaves")).toEqual(["Leaf"]);
  });

  test("never lists hidden pieces on their own", () => {
    expect(names("bauble")).toEqual(["Bauble"]);
  });

  test("an empty search finds nothing", () => {
    expect(names("   ")).toEqual([]);
    expect(searchWords("")).toEqual([]);
  });
});

describe("searchPages", () => {
  const pages = [
    { title: "Can I return my order?", href: "/faq#returns", summary: "Yes, within 14 days.", text: "refund delivery cost" },
    { title: "How much is delivery?", href: "/faq#delivery", summary: "UK delivery is £3.", text: "shipping" },
    { title: "Contact", href: "/contact", summary: "Send us a message.", text: "email" },
  ];
  const titles = (query: string) => searchPages(query, pages).map((p) => p.title);

  test("finds pages by their text, with title matches first", () => {
    expect(titles("delivery")).toEqual(["How much is delivery?", "Can I return my order?"]);
    expect(titles("shipping")).toEqual(["How much is delivery?"]);
  });

  test("an empty search finds nothing", () => {
    expect(titles(" ")).toEqual([]);
  });
});
