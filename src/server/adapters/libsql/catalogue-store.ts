import { and, asc, eq, max } from "drizzle-orm";
import type { CatalogueFiles, Collection, ProductFileEntry } from "../../domain/catalogue";
import type { CatalogueStore, MediaStore } from "../../ports/catalogue";
import type { Database } from "./client";
import { collections, media, productPieces, products } from "./schema";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

// Null columns become missing fields, so entries look as they did in the files
const optional = <T>(value: T | null) => value ?? undefined;

function tidy<T extends object>(entry: T): T {
  return Object.fromEntries(Object.entries(entry).filter(([, value]) => value !== undefined)) as T;
}

async function insertProduct(tx: Database | Transaction, collection: string, entry: ProductFileEntry, position: number) {
  const { slug, name, price, description, size, image, alt, stock, options, photos, details } = entry;
  const row = {
    collection,
    name,
    price: price ?? null,
    description,
    size: size ?? null,
    image: image ?? null,
    alt: alt ?? null,
    stock: stock ?? null,
    options: options ?? null,
    photos: photos && photos.length > 0 ? photos : null,
    details: details ?? null,
    position,
  };
  await tx.insert(products).values({ slug, ...row }).onConflictDoUpdate({ target: products.slug, set: row });
  await tx.delete(productPieces).where(eq(productPieces.product, slug));
  const pieces = (entry.variants ?? []).map((v, i) => ({
    slug: v.slug,
    product: slug,
    label: v.label,
    price: v.price ?? null,
    size: v.size ?? null,
    image: v.image ?? null,
    alt: v.alt ?? null,
    stock: v.stock,
    position: i,
  }));
  if (pieces.length > 0) await tx.insert(productPieces).values(pieces);
}

export function createCatalogueStore(db: Database): CatalogueStore {
  return {
    async load(): Promise<CatalogueFiles> {
      const [collectionRows, productRows, pieceRows] = await Promise.all([
        db.select().from(collections).orderBy(asc(collections.position)),
        db.select().from(products).orderBy(asc(products.position)),
        db.select().from(productPieces).orderBy(asc(productPieces.position)),
      ]);

      const entries: Record<string, ProductFileEntry[]> = Object.fromEntries(collectionRows.map((c) => [c.slug, []]));
      for (const p of productRows) {
        const variants = pieceRows
          .filter((v) => v.product === p.slug)
          .map((v) =>
            tidy({
              slug: v.slug,
              label: v.label,
              price: optional(v.price),
              size: optional(v.size),
              image: optional(v.image),
              alt: optional(v.alt),
              stock: v.stock,
            }),
          );
        (entries[p.collection] ??= []).push(
          tidy({
            slug: p.slug,
            name: p.name,
            price: optional(p.price),
            description: p.description,
            size: optional(p.size),
            image: optional(p.image),
            alt: optional(p.alt),
            stock: optional(p.stock),
            options: optional(p.options),
            photos: optional(p.photos),
            details: optional(p.details),
            variants: variants.length > 0 ? variants : undefined,
          }),
        );
      }

      return {
        collections: collectionRows.map((c) =>
          tidy({
            slug: c.slug,
            name: c.name,
            description: c.description,
            image: optional(c.image),
            comingSoon: c.comingSoon || undefined,
            waitlist: c.waitlist || undefined,
          }),
        ),
        products: entries,
      };
    },

    async saveCollection(collection: Collection) {
      const row = {
        name: collection.name,
        description: collection.description,
        image: collection.image ?? null,
        comingSoon: !!collection.comingSoon,
        waitlist: !!collection.waitlist,
      };
      await db.transaction(async (tx) => {
        const [{ last }] = await tx.select({ last: max(collections.position) }).from(collections);
        await tx
          .insert(collections)
          .values({ slug: collection.slug, ...row, position: (last ?? -1) + 1 })
          .onConflictDoUpdate({ target: collections.slug, set: row });
      });
    },

    async saveProduct(collection: string, entry: ProductFileEntry) {
      await db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ position: products.position, collection: products.collection })
          .from(products)
          .where(eq(products.slug, entry.slug));
        let position = existing?.position;
        // New, or moved to another collection: at the end of the collection
        if (position === undefined || existing.collection !== collection) {
          const [{ last }] = await tx
            .select({ last: max(products.position) })
            .from(products)
            .where(eq(products.collection, collection));
          position = (last ?? -1) + 1;
        }
        await insertProduct(tx, collection, entry, position);
      });
    },

    async deleteProduct(slug: string) {
      await db.transaction(async (tx) => {
        await tx.delete(productPieces).where(eq(productPieces.product, slug));
        await tx.delete(products).where(eq(products.slug, slug));
      });
    },

    async reorderProducts(collection: string, slugs: string[]) {
      await db.transaction(async (tx) => {
        for (const [position, slug] of slugs.entries()) {
          await tx
            .update(products)
            .set({ position })
            .where(and(eq(products.slug, slug), eq(products.collection, collection)));
        }
      });
    },

    async reorderCollections(slugs: string[]) {
      await db.transaction(async (tx) => {
        for (const [position, slug] of slugs.entries()) {
          await tx.update(collections).set({ position }).where(eq(collections.slug, slug));
        }
      });
    },

    async importFiles(files: CatalogueFiles) {
      await db.transaction(async (tx) => {
        const [{ count }] = await tx.select({ count: max(collections.position) }).from(collections);
        const [anyProduct] = await tx.select({ slug: products.slug }).from(products).limit(1);
        if (count !== null || anyProduct) throw new Error("The catalogue isn't empty, so nothing was imported");

        for (const [i, c] of files.collections.entries()) {
          await tx.insert(collections).values({
            slug: c.slug,
            name: c.name,
            description: c.description,
            image: c.image ?? null,
            comingSoon: !!c.comingSoon,
            waitlist: !!c.waitlist,
            position: i,
          });
        }
        for (const [collection, entries] of Object.entries(files.products)) {
          for (const [i, entry] of entries.entries()) await insertProduct(tx, collection, entry, i);
        }
      });
    },
  };
}

export function createMediaStore(db: Database): MediaStore {
  return {
    async save(id, { contentType, data }, at) {
      await db.insert(media).values({ id, contentType, data: Buffer.from(data), createdAt: at });
    },
    async get(id) {
      const [row] = await db.select().from(media).where(eq(media.id, id));
      return row ? { contentType: row.contentType, data: new Uint8Array(row.data) } : null;
    },
  };
}
