import "server-only";
import { getCatalogueStore } from "@/server/composition";
import { adminHref } from "../session";

// What every product form needs: the collections, the products a set can be
// made from, and where photos are uploaded
export async function productFormData() {
  const files = await getCatalogueStore().load();
  const collections = files.collections.map(({ slug, name }) => ({ slug, name }));
  const setChoices = Object.entries(files.products).flatMap(([collection, entries]) =>
    entries.filter((e) => e.stock !== undefined).map((e) => ({ slug: e.slug, name: e.name, collection })),
  );
  return { files, collections, setChoices, uploadUrl: adminHref("/upload") };
}
