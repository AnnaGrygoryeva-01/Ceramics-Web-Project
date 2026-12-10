import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import SortedProductList, { type CollectionTeaser } from "@/components/SortedProductList";
import type { Collection, Product } from "@/lib/products";
import { getCatalogue } from "@/server/catalogue";

export const metadata: Metadata = { title: "Shop All" };

// Collections shown as one card linking to their own page, rather than every
// product, because their products are variations of one thing (brush sizes, sets)
const AS_ONE_CARD = ["brushes"];

// Every product, taking one from each collection in turn so the "Featured" order
// is a mix rather than one collection after another. A collection in AS_ONE_CARD
// is a single card, in its first product's place.
function mixCollections(collections: Collection[], products: Product[]) {
  const lists = collections.map((c): (Product | CollectionTeaser)[] => {
    const own = products.filter((p) => p.collection === c.slug);
    return AS_ONE_CARD.includes(c.slug) ? [{ teaser: c, products: own }] : own;
  });
  const longest = Math.max(...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list[i] ?? [])).flat();
}

export default function ShopAllPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <ShopAll />
    </Suspense>
  );
}

async function ShopAll() {
  const catalogue = await getCatalogue();
  const [all, stored] = await Promise.all([catalogue.listCollections(), catalogue.listProducts()]);
  // Collections that aren't open yet are left out, with their products
  const collections = all.filter((c) => !c.comingSoon);
  const products = mixCollections(collections, stored);
  // A collection shown as one card has its own page, so it isn't a filter here
  const filters = collections.filter((c) => !AS_ONE_CARD.includes(c.slug));

  // Same layout as a collection page (--count: see .collection in globals.sass)
  return (
    <div className="collection collection--all" style={{ "--count": products.length } as CSSProperties}>
      <Link href="/shop">&larr; Back to shop</Link>
      <h1>Shop All</h1>
      <p>A mix of everything we make: ceramics from every collection, plus our Petrykivka brushes.</p>
      <SortedProductList products={products} collections={filters} />
    </div>
  );
}
