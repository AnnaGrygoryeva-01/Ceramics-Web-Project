import type { Collection, Product } from "./products";

// Lower case, without accents, so "Floral" finds "floral" and "cafe" finds "café"
const normalise = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// The words of a search, e.g. "  Blue  vase " -> ["blue", "vase"]
export const searchWords = (query: string) => normalise(query).split(/\s+/).filter(Boolean);

// Products whose name or collection name contain every word of the search, in
// their shown order. Only when none do are descriptions and sizes searched too,
// so "brush" finds the brushes rather than every piece painted with one. Hidden
// products (pieces of another product) are never listed on their own.
export function searchProducts(query: string, products: Product[], collections: Collection[]) {
  const words = searchWords(query);
  if (words.length === 0) return [];
  const collectionName = new Map(collections.map((c) => [c.slug, c.name]));
  const listed = products.filter((product) => !product.hidden);
  const matching = (fields: (product: Product) => (string | undefined)[]) =>
    listed.filter((product) => {
      const text = normalise(fields(product).filter(Boolean).join(" "));
      return words.every((word) => text.includes(word));
    });

  const byName = matching((p) => [p.name, collectionName.get(p.collection)]);
  return byName.length > 0 ? byName : matching((p) => [p.name, collectionName.get(p.collection), p.description, p.size]);
}

// A page (or a spot on one, like an FAQ question) that search can find
export type SitePage = { title: string; href: string; summary: string; text: string };

// Pages whose title or text contain every word of the search, those matching
// in the title first
export function searchPages(query: string, pages: SitePage[]) {
  const words = searchWords(query);
  if (words.length === 0) return [];
  const has = (text: string) => {
    const normalised = normalise(text);
    return words.every((word) => normalised.includes(word));
  };
  const found = pages.filter((page) => has(`${page.title} ${page.summary} ${page.text}`));
  return found.toSorted((a, b) => Number(has(b.title)) - Number(has(a.title)));
}
