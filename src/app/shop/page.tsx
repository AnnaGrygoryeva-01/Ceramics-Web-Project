import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import CollectionCards from "@/components/CollectionCards";
import { getCatalogue } from "@/server/catalogue";

export const metadata: Metadata = { title: "Shop" };

export default function ShopPage() {
  return (
    <>
      <h1 className="shop-heading">Handmade ceramics, inspired by Ukrainian folk art. Made in the UK.</h1>
      {/* "Shop all" sits beside the heading, so it isn't read as the cards' title */}
      <div className="shop-section-head">
        <h2>Collections</h2>
        <Link href="/shop/all" prefetch className="button">
          Shop all
        </Link>
      </div>

      <Suspense fallback={<p>Loading…</p>}>
        <Collections />
      </Suspense>
    </>
  );
}

async function Collections() {
  const catalogue = await getCatalogue();
  return <CollectionCards collections={await catalogue.listCollections()} />;
}
