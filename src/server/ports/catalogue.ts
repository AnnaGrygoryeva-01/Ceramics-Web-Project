import type { CatalogueFiles, Collection, Product, ProductFileEntry } from "../domain/catalogue";

export interface CatalogueReader {
  listCollections(): Promise<Collection[]>;
  getCollection(slug: string): Promise<Collection | null>;
  // Filter by collection slug. Hidden products (pieces) are left out unless asked for.
  listProducts(filter?: { collection?: string; includeHidden?: boolean }): Promise<Product[]>;
  getProduct(slug: string): Promise<Product | null>;
}

// Where the catalogue is kept and edited (the database). The shop reads it
// through a CatalogueReader built from load().
export interface CatalogueStore {
  load(): Promise<CatalogueFiles>;
  // Adds the collection, or updates it in place (keeping its position)
  saveCollection(collection: Collection): Promise<void>;
  // Adds the product at the end of its collection, or updates it in place,
  // replacing its pieces. A product's slug never changes: it's in links and carts.
  saveProduct(collection: string, entry: ProductFileEntry): Promise<void>;
  deleteProduct(slug: string): Promise<void>;
  // Puts a collection's products, or the collections, in the order given
  reorderProducts(collection: string, slugs: string[]): Promise<void>;
  reorderCollections(slugs: string[]): Promise<void>;
  // Fills an empty catalogue, e.g. from the JSON files. Refuses if it isn't empty.
  importFiles(files: CatalogueFiles): Promise<void>;
}

export type MediaFile = { contentType: string; data: Uint8Array };

// Photos uploaded in the admin pages
export interface MediaStore {
  save(id: string, file: MediaFile, at: Date): Promise<void>;
  get(id: string): Promise<MediaFile | null>;
}
