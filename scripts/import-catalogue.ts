// `npm run db:import`: copies the collections and products from the JSON files in
// src/data into the database, once, before the site reads them from there. Only
// fills an empty catalogue, so it can't overwrite edits made in the admin pages.
// Run `npm run db:push` first, so the tables exist.
import { catalogueFiles } from "@/data/catalogue";
import { checkCatalogue } from "@/server/adapters/json/catalogue-reader";
import { createCatalogueStore } from "@/server/adapters/libsql/catalogue-store";
import { createDatabase } from "@/server/adapters/libsql/client";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set, add it to .env");

  const problems = checkCatalogue(catalogueFiles);
  if (problems.length > 0) throw new Error(`the files have problems, nothing was imported:\n  ${problems.join("\n  ")}`);

  const store = createCatalogueStore(createDatabase({ url, authToken: process.env.DATABASE_TOKEN || undefined }));
  await store.importFiles(catalogueFiles);

  // Read back what was saved, as the site will see it
  const saved = await store.load();
  const products = Object.values(saved.products).flat();
  const pieces = products.flatMap((p) => p.variants ?? []);
  console.log(`Imported ${saved.collections.length} collections, ${products.length} products and ${pieces.length} pieces.`);
}

main().catch((error) => {
  console.error(`db:import: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
});
