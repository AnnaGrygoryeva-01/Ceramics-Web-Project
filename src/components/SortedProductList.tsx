"use client";

import { useState } from "react";
import { isSoldOut } from "@/lib/cart-stock";
import { useProductLookup } from "@/lib/catalogue-store";
import type { Collection, Product } from "@/lib/products";
import ProductCard from "./ProductCard";
import Dropdown from "./Dropdown";

type SoldOut = (product: Product) => boolean;

const sortOptions = {
  default: { label: "Featured", compare: null },
  // Sold out last, otherwise in the featured order (the sort keeps ties in place)
  availability: {
    label: "Availability",
    compare: (a: Product, b: Product, soldOut: SoldOut) => Number(soldOut(a)) - Number(soldOut(b)),
  },
  "price-asc": { label: "Price: low to high", compare: (a: Product, b: Product) => a.price - b.price },
  "price-desc": { label: "Price: high to low", compare: (a: Product, b: Product) => b.price - a.price },
} as const;

type SortKey = keyof typeof sortOptions;
const sortKeys = Object.keys(sortOptions) as SortKey[];

const ALL = "all";

// Pass `collections` to also show a "Collection" filter (Shop All page only)
export default function SortedProductList({
  products,
  collections,
}: {
  products: Product[];
  collections?: Collection[];
}) {
  const [sort, setSort] = useState<SortKey>("default");
  const [collection, setCollection] = useState(ALL);
  // A set or a product with pieces is sold out when what it's made of is. Until
  // the products load, only a product's own stock is known.
  const getProduct = useProductLookup();
  const soldOut: SoldOut = (p) => (getProduct ? isSoldOut(getProduct, p) : !p.options && !p.stock);
  const { compare } = sortOptions[sort];
  const filtered = collection === ALL ? products : products.filter((p) => p.collection === collection);
  const sorted = compare ? filtered.toSorted((a, b) => compare(a, b, soldOut)) : filtered;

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
        {sorted.map((product) => (
          <ProductCard key={product.slug} product={product} />
        ))}
      </div>
    </>
  );
}
