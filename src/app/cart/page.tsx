import type { Metadata } from "next";
import CartView from "./CartView";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  // The heading depends on whether the cart is empty, so CartView shows it
  return <CartView />;
}
