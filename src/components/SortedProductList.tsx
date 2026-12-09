"use client";

import { useState } from "react";
import { isSoldOut } from "@/lib/cart-stock";
import { useProductLookup } from "@/lib/catalogue-store";
import type { Collection, Product } from "@/lib/products";
import CollectionTeaserCard from "./CollectionTeaserCard";
import ProductCard from "./ProductCard";
import Dropdown from "./Dropdown";

// A whole collection shown as one card that links to its own page (see
// CollectionTeaserCard), in the list alongside single products
export type CollectionTeaser = { teaser: Collection; products: Product[] };
type Item = Product | CollectionTeaser;

const isTeaser = (item: Item): item is CollectionTeaser => "teaser" in item;
const collectionOf = (item: Item) => (isTeaser(item) ? item.teaser.slug : item.collection);
// A collection card is priced from its cheapest product
const priceOf = (item: Item) => (isTeaser(item) ? Math.min(...item.products.map((p) => p.price)) : item.price);

type SoldOut = (product: Product) => boolean;

// Whatever the order, what's for sale comes first and sold out pieces go to the
// end. Ties keep the featured order (the sort is stable).
const sortOptions = {
  default: { label: "Featured", compare: () => 0 },
  "price-asc": { label: "Price: low to high", compare: (a: Item, b: Item) => priceOf(a) - priceOf(b) },
  "price-desc": { label: "Price: high to low", compare: (a: Item, b: Item) => priceOf(b) - priceOf(a) },
} as const;

type SortKey = keyof typeof sortOptions;
const sortKeys = Object.keys(sortOptions) as SortKey[];

const ALL = "all";

// Pass `collections` to also show a "Collection" filter (Shop All page only)
export default function SortedProductList({
  products,
  collections,
}: {
  products: Item[];
  collections?: Collection[];
}) {
  const [sort, setSort] = useState<SortKey>("default");
  const [collection, setCollection] = useState(ALL);
  // A set or a product with pieces is sold out when what it's made of is. Until
  // the products load, only a product's own stock is known.
  const getProduct = useProductLookup();
  const soldOut: SoldOut = (p) => (getProduct ? isSoldOut(getProduct, p) : !p.options && !p.stock);
  // A collection card is sold out when everything in it is
  const itemSoldOut = (item: Item) => (isTeaser(item) ? item.products.every(soldOut) : soldOut(item));
  const { compare } = sortOptions[sort];
  const filtered = collection === ALL ? products : products.filter((item) => collectionOf(item) === collection);
  const sorted = filtered.toSorted((a, b) => Number(itemSoldOut(a)) - Number(itemSoldOut(b)) || compare(a, b));

  return (
    <>
      <div className="list-controls">
        {collections && (
          <Dropdown
            className="sort"
            label="Collection"
            options={[
              { value: ALL, label: "All collections" },
              ...collections.map((c) => ({ value: c.slug, label: c.name })),
            ]}
            value={collection}
            onChange={setCollection}
          />
        )}
        <Dropdown
          className="sort"
          label="Sort by"
          options={sortKeys.map((key) => ({ value: key, label: sortOptions[key].label }))}
          value={sort}
          onChange={setSort}
        />
      </div>
      <div className="product-grid">
        {sorted.map((item) =>
          isTeaser(item) ? (
            <CollectionTeaserCard key={item.teaser.slug} collection={item.teaser} products={item.products} />
          ) : (
            <ProductCard key={item.slug} product={item} />
          ),
        )}
      </div>
    </>
  );
}
