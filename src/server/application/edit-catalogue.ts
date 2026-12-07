import { checkCatalogue } from "../adapters/json/catalogue-reader";
import type { CatalogueFiles, Collection, ProductFileEntry } from "../domain/catalogue";

// The rules for editing the catalogue in the admin pages. A change is checked
// against the whole catalogue with the change made, with the same checks the
// JSON files had (checkCatalogue), so the shop can never be left broken: no
// missing prices or stock, no slug used twice, no set pointing at a deleted
// product. Only problems the change itself causes block it.

export type EditResult = { ok: true } | { ok: false; problems: string[] };

// "Small Star Ornament" -> "small-star-ornament", for a new product's address
export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const isSlug = (slug: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);

// "£9.50", "9.5" or "9" -> 950 pence. Null if it isn't a price.
export function parsePrice(text: string): number | null {
  const cleaned = text.trim().replace(/^£/, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

// What's wrong after the change that wasn't wrong before, in the names the admin
// knows: "Bow Ornament, No. 2: ..." rather than "bow-ornament-02: ..."
function newProblems(before: CatalogueFiles, after: CatalogueFiles) {
  const old = new Set(checkCatalogue(before));
  return checkCatalogue(after)
    .filter((p) => !old.has(p))
    .map((p) => readable(p, [before, after]));
}

function readable(problem: string, catalogues: CatalogueFiles[]) {
  const names = new Map<string, string>();
  for (const files of catalogues) {
    for (const entry of Object.values(files.products).flat()) {
      names.set(entry.slug, entry.name);
      for (const v of entry.variants ?? []) names.set(v.slug, `${entry.name}, ${v.label || "piece"}`);
    }
  }
  return problem
    .replace(/^([a-z0-9-]+): /, (whole, slug) => (names.has(slug) ? `${names.get(slug)}: ` : whole))
    .replace(/"([a-z0-9-]+)"/g, (whole, slug) => (names.has(slug) ? `"${names.get(slug)}"` : whole));
}

function withoutProduct(files: CatalogueFiles, slug: string): CatalogueFiles {
  return {
    ...files,
    products: Object.fromEntries(Object.entries(files.products).map(([c, entries]) => [c, entries.filter((e) => e.slug !== slug)])),
  };
}

const allSlugs = (files: CatalogueFiles) =>
  Object.values(files.products)
    .flat()
    .flatMap((e) => [e.slug, ...(e.variants ?? []).map((v) => v.slug)]);

// Saving a product, new or edited (isNew: a new one can't take a slug in use)
export function checkProductSave(
  files: CatalogueFiles,
  collection: string,
  entry: ProductFileEntry,
  isNew: boolean,
): EditResult {
  const problems: string[] = [];
  if (!files.collections.some((c) => c.slug === collection)) problems.push("Choose a collection.");
  if (!entry.name.trim()) problems.push("The product needs a name.");
  if (!isSlug(entry.slug)) problems.push("The web address may only use lowercase letters, numbers and dashes.");
  if (isNew && allSlugs(files).includes(entry.slug)) {
    problems.push(`The web address "${entry.slug}" is already used by another product or piece.`);
  }
  if (problems.length > 0) return { ok: false, problems };

  const rest = withoutProduct(files, entry.slug);
  const after: CatalogueFiles = {
    ...rest,
    products: { ...rest.products, [collection]: [...(rest.products[collection] ?? []), entry] },
  };
  const found = newProblems(files, after);
  return found.length > 0 ? { ok: false, problems: found } : { ok: true };
}

// Deleting a product: refused while a set still offers it as a choice
export function checkProductDelete(files: CatalogueFiles, slug: string): EditResult {
  const found = newProblems(files, withoutProduct(files, slug));
  return found.length > 0 ? { ok: false, problems: found } : { ok: true };
}

export function checkCollectionSave(files: CatalogueFiles, collection: Collection, isNew: boolean): EditResult {
  const problems: string[] = [];
  if (!collection.name.trim()) problems.push("The collection needs a name.");
  if (!isSlug(collection.slug)) problems.push("The web address may only use lowercase letters, numbers and dashes.");
  if (isNew && files.collections.some((c) => c.slug === collection.slug)) {
    problems.push(`There's already a collection at "${collection.slug}".`);
  }
  return problems.length > 0 ? { ok: false, problems } : { ok: true };
}

// The order after moving one item a place up (-1) or down (1). Unchanged at
// either end, or for an item that isn't there.
export function moveInOrder(order: string[], slug: string, by: -1 | 1) {
  const from = order.indexOf(slug);
  const to = from + by;
  if (from === -1 || to < 0 || to >= order.length) return order;
  const moved = [...order];
  [moved[from], moved[to]] = [moved[to], moved[from]];
  return moved;
}

// The next free piece slug for a product: star-01, star-02, ...
export function nextPieceSlug(productSlug: string, taken: string[]) {
  for (let n = 1; ; n++) {
    const slug = `${productSlug}-${String(n).padStart(2, "0")}`;
    if (!taken.includes(slug)) return slug;
  }
}
