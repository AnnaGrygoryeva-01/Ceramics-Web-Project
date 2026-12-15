"use client";

import { isSoldOut } from "@/lib/cart-stock";
import { useProductLookup } from "@/lib/catalogue-store";
import type { Product } from "@/lib/products";

// "Sold out" on a card's photo, once nothing of the product is left. A set or a
// product with pieces is sold out when what it's made of is, which is known once
// the products load; until then only a product's own stock is.
export default function SoldOutLabel({ product }: { product: Product }) {
  const getProduct = useProductLookup();
  const soldOut = getProduct ? isSoldOut(getProduct, product) : !product.options && !product.stock;
  return soldOut ? <span className="sold-out-label">Sold out</span> : null;
}
