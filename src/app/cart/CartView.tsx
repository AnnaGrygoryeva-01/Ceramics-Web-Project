"use client";

import Link from "next/link";
import { clearCart, setQuantity } from "@/lib/cart";
import { useCartLines } from "@/lib/cart-lines";
import CartTable from "./CartTable";

// "Your cart is empty" and a way back to the shop, centred. It's the cart page's
// heading (h1); on the checkout page, which has its own, it's an h2.
export function EmptyCart({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  return (
    <div className="empty-cart">
      <Heading>Your cart is empty</Heading>
      <Link href="/shop" className="button">
        Continue shopping
      </Link>
    </div>
  );
}

export default function CartView() {
  const { lines, count } = useCartLines();

  if (!lines) return count > 0 ? <p>Loading…</p> : <EmptyCart heading="h1" />;
  if (lines.length === 0) return <EmptyCart heading="h1" />;

  return (
    <>
      <h1>Your cart</h1>
      <CartTable lines={lines} onSetQuantity={setQuantity} onClear={clearCart} />
    </>
  );
}
