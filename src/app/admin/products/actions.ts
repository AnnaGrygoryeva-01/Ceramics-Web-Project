"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  checkCollectionSave,
  checkProductDelete,
  checkProductSave,
  moveInOrder,
} from "@/server/application/edit-catalogue";
import { CATALOGUE_TAG, getCatalogueStore, getOrderStore } from "@/server/composition";
import type { Collection } from "@/server/domain/catalogue";
import { adminHref, requireAdmin } from "../session";
import { draftToEntry, type ProductDraft } from "./draft";
import { toMade } from "./stock";

// Only failures come back: a save goes on to the saved page (see the redirects)
export type SaveState = { ok: false; problems: string[] } | null;

const failed = (problems: string[]): SaveState => ({ ok: false, problems });


// Saves a product from the product form. The form sends it as JSON (see
// ProductDraft); photos were uploaded already (see ../upload).
export async function saveProductAction(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdmin();
  let draft: ProductDraft;
  try {
    draft = JSON.parse(String(formData.get("draft")));
  } catch {
    return failed(["The form couldn't be read. Please reload the page and try again."]);
  }

  const { entry: typed, problems } = draftToEntry(draft);
  if (problems.length > 0) return failed(problems);
  // Stock was typed as what's left; the catalogue keeps how many were made
  const entry = toMade(typed, await getOrderStore().heldStock());

  const store = getCatalogueStore();
  const check = checkProductSave(await store.load(), draft.collection, entry, draft.isNew);
  if (!check.ok) return failed(check.problems);

  await store.saveProduct(draft.collection, entry);
  updateTag(CATALOGUE_TAG); // The shop shows the change on the next request
  // Back to the product's page, which shows what was saved and says so
  redirect(adminHref(`/products/${entry.slug}?saved=${draft.isNew ? "new" : "1"}`));
}

export async function deleteProductAction(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdmin();
  const slug = String(formData.get("slug") ?? "");
  const store = getCatalogueStore();
  const check = checkProductDelete(await store.load(), slug);
  if (!check.ok) {
    return failed(["It can't be deleted while a set offers it as a choice:", ...check.problems]);
  }
  await store.deleteProduct(slug);
  updateTag(CATALOGUE_TAG);
  redirect(adminHref("/products?deleted=1"));
}

// "Move up" / "Move down" on the products list: changes the order the shop
// shows a collection's products in (its "Featured" order), or the collections
export async function moveAction(formData: FormData) {
  await requireAdmin();
  const slug = String(formData.get("slug") ?? "");
  const by = formData.get("direction") === "up" ? -1 : 1;
  const store = getCatalogueStore();
  const files = await store.load();

  if (formData.get("kind") === "collection") {
    await store.reorderCollections(moveInOrder(files.collections.map((c) => c.slug), slug, by));
  } else {
    const collection = String(formData.get("collection") ?? "");
    const order = (files.products[collection] ?? []).map((p) => p.slug);
    await store.reorderProducts(collection, moveInOrder(order, slug, by));
  }
  updateTag(CATALOGUE_TAG); // The shop shows the new order; this page re-renders with it
}

export async function saveCollectionAction(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdmin();
  const field = (name: string) => String(formData.get(name) ?? "").trim();
  const isNew = formData.get("isNew") === "true";
  const collection: Collection = {
    slug: field("slug"),
    name: field("name"),
    description: field("description"),
    image: field("image") || undefined,
    comingSoon: formData.get("comingSoon") === "on" || undefined,
    waitlist: formData.get("waitlist") === "on" || undefined,
  };

  const store = getCatalogueStore();
  const check = checkCollectionSave(await store.load(), collection, isNew);
  if (!check.ok) return failed(check.problems);

  await store.saveCollection(collection);
  updateTag(CATALOGUE_TAG);
  redirect(adminHref(`/collections/${collection.slug}?saved=1`));
}
