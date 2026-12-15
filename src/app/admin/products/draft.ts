import { defaultDetails, type ProductFileEntry } from "@/server/domain/catalogue";
import { parsePrice } from "@/server/application/edit-catalogue";

// A product as the admin form holds it: prices and stock still as typed text,
// and one of three kinds. Sent to the server as JSON when saved.
export type ProductKind = "single" | "pieces" | "set";

export type PieceDraft = { slug: string; label: string; price: string; size: string; image: string; alt: string; stock: string };

export type ProductDraft = {
  isNew: boolean;
  collection: string;
  slug: string;
  name: string;
  description: string;
  size: string;
  kind: ProductKind;
  price: string; // For pieces: the price of any piece without its own
  image: string;
  alt: string;
  photos: { image: string; alt: string }[]; // More photos; slots without a photo are dropped
  stock: string;
  pieces: PieceDraft[];
  set: { label: string; count: string; values: Record<string, string> }; // Choice shown -> product slug
  // Shown under "Details" on the product's page; empty means not shown
  material: string;
  technique: string[];
  finish: string;
};

const text = (value: string) => value.trim() || undefined;

function stockOf(value: string, what: string, problems: string[]) {
  if (!/^\d+$/.test(value.trim())) {
    problems.push(`${what}: stock must be a whole number, 0 or more.`);
    return 0;
  }
  return Number(value.trim());
}

function priceOf(value: string, what: string, problems: string[], optional = false) {
  if (optional && !value.trim()) return undefined;
  const price = parsePrice(value);
  if (price === null || price === 0) {
    problems.push(`${what}: enter a price like 9.50.`);
    return undefined;
  }
  return price;
}

// The draft as it's stored, or what's wrong with what was typed
export function draftToEntry(draft: ProductDraft): { entry: ProductFileEntry; problems: string[] } {
  const problems: string[] = [];
  const photos = draft.photos.filter((p) => p.image).map((p) => ({ image: p.image, alt: p.alt.trim() }));
  const base = {
    slug: draft.slug.trim(),
    name: draft.name.trim(),
    description: draft.description.trim(),
    size: text(draft.size),
    photos: photos.length > 0 ? photos : undefined,
    // Always stored, even with nothing chosen: then the page shows no details,
    // rather than the usual ones
    details: {
      material: text(draft.material),
      technique: draft.technique.length > 0 ? draft.technique : undefined,
      finish: text(draft.finish),
    },
  };

  if (draft.kind === "pieces") {
    if (draft.pieces.length === 0) problems.push("Add at least one piece.");
    const variants = draft.pieces.map((p, i) => {
      const what = p.label.trim() || `Piece ${i + 1}`;
      if (!p.label.trim()) problems.push(`Piece ${i + 1}: give it a label, such as "No. ${i + 1}".`);
      return {
        slug: p.slug,
        label: p.label.trim(),
        price: priceOf(p.price, what, problems, true),
        size: text(p.size),
        image: text(p.image),
        alt: text(p.alt),
        stock: stockOf(p.stock, what, problems),
      };
    });
    // A product price is needed only for pieces without their own
    const needsPrice = variants.some((v) => v.price === undefined);
    const price = needsPrice || draft.price.trim() ? priceOf(draft.price, "Price", problems) : undefined;
    return { entry: tidy({ ...base, price, image: text(draft.image), alt: text(draft.alt), variants }), problems };
  }

  const price = priceOf(draft.price, "Price", problems);
  if (draft.kind === "set") {
    const count = Number(draft.set.count);
    if (!Number.isInteger(count) || count < 2) problems.push("A set needs at least 2 picks.");
    if (Object.keys(draft.set.values).length === 0) problems.push("Choose which products the set can be made from.");
    const options = { label: draft.set.label.trim() || "Item", count, values: draft.set.values };
    return { entry: tidy({ ...base, price, image: text(draft.image), alt: text(draft.alt), options }), problems };
  }

  const stock = stockOf(draft.stock, "Stock", problems);
  return { entry: tidy({ ...base, price, image: text(draft.image), alt: text(draft.alt), stock }), problems };
}

function tidy<T extends object>(entry: T): T {
  const clean = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(clean)
      : value && typeof value === "object"
        ? Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, clean(v)]))
        : value;
  return clean(entry) as T;
}

// The form's starting point for an existing product
export function entryToDraft(collection: string, entry: ProductFileEntry): ProductDraft {
  const kind: ProductKind = entry.options ? "set" : entry.variants?.length ? "pieces" : "single";
  const pounds = (pence?: number) => (pence === undefined ? "" : (pence / 100).toFixed(2));
  return {
    isNew: false,
    collection,
    slug: entry.slug,
    name: entry.name,
    description: entry.description,
    size: entry.size ?? "",
    kind,
    price: pounds(entry.price),
    image: entry.image ?? "",
    alt: entry.alt ?? "",
    photos: entry.photos ?? [],
    stock: entry.stock === undefined ? "1" : String(entry.stock),
    pieces: (entry.variants ?? []).map((v) => ({
      slug: v.slug,
      label: v.label,
      price: pounds(v.price),
      size: v.size ?? "",
      image: v.image ?? "",
      alt: v.alt ?? "",
      stock: String(v.stock),
    })),
    set: {
      label: entry.options?.label ?? "Item",
      count: String(entry.options?.count ?? 2),
      values: entry.options?.values ?? {},
    },
    // What the shop shows for it now: its own details, or the usual ones
    ...detailsDraft(entry.details ?? defaultDetails(collection)),
  };
}

function detailsDraft(details: ProductFileEntry["details"]) {
  return { material: details?.material ?? "", technique: details?.technique ?? [], finish: details?.finish ?? "" };
}

export function emptyDraft(collection: string): ProductDraft {
  return {
    isNew: true,
    collection,
    slug: "",
    name: "",
    description: "",
    size: "",
    kind: "single",
    price: "",
    image: "",
    alt: "",
    photos: [],
    stock: "1",
    pieces: [],
    set: { label: "Item", count: "2", values: {} },
    // A new piece starts with the usual details
    ...detailsDraft(defaultDetails(collection)),
  };
}
