import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import BrushCare from "@/components/BrushCare";
import BrushShop from "@/components/BrushShop";
import SnowBackground from "@/components/SnowBackground";
import SortedProductList from "@/components/SortedProductList";
import WaitlistForm from "@/components/WaitlistForm";
import { isSoldOut } from "@/lib/cart-stock";
import { hasSnow, hasWaitlist } from "@/lib/products";
import { sharedOpenGraph } from "@/lib/site";
import { getCatalogue } from "@/server/catalogue";

export async function generateMetadata({
  params,
}: PageProps<"/shop/[collection]">): Promise<Metadata> {
  const { collection: slug } = await params;
  const catalogue = await getCatalogue();
  const collection = await catalogue.getCollection(slug);
  if (!collection) return { title: "Not found" };
  // The share picture comes from opengraph-image.tsx beside this page
  return {
    title: collection.name,
    description: collection.description,
    openGraph: { ...sharedOpenGraph, title: collection.name, description: collection.description },
  };
}

// Reading the URL (params) and the catalogue has to happen inside <Suspense> so
// navigations can start instantly. Links here use `prefetch`, so the content is
// usually ready before the click.
export default function CollectionPage({ params }: PageProps<"/shop/[collection]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Collection params={params} />
    </Suspense>
  );
}

async function Collection({ params }: Pick<PageProps<"/shop/[collection]">, "params">) {
  const { collection: slug } = await params;
  const catalogue = await getCatalogue();
  const collection = await catalogue.getCollection(slug);
  if (!collection) notFound();

  const products = await catalogue.listProducts({ collection: collection.slug });

  // Not open yet: the title and description, then just "Coming soon"
  if (collection.comingSoon) {
    return (
      <div className={`collection collection--${collection.slug}`}>
        <Link href="/shop">&larr; Back to shop</Link>
        <header className="collection__header">
          <h1>{collection.name}</h1>
          <p>{collection.description}</p>
        </header>
        <p className="coming-soon">Coming soon</p>
        <WaitlistForm collection={collection.slug} />
      </div>
    );
  }

  // The brushes are shown as one product: photos, then a choice of single brush
  // or set, and the sizes (see BrushShop)
  if (collection.slug === "brushes") {
    return (
      <div className="collection collection--brushes">
        <Link href="/shop">&larr; Back to shop</Link>
        <BrushShop name={collection.name} description={collection.description} products={products} />
        <BrushCare />
      </div>
    );
  }

  // Everything sold out (pieces and sets count by what they're made of): say so
  // once at the top, with the waitlist right there, rather than only through a
  // card per piece. The sold pieces still show below.
  const withPieces = await catalogue.listProducts({ collection: collection.slug, includeHidden: true });
  const bySlug = new Map(withPieces.map((p) => [p.slug, p]));
  const allSold = products.length > 0 && products.every((p) => isSoldOut((s) => bySlug.get(s), p));
  const waitlist = hasWaitlist(collection);

  // --count lets the section narrow to fit when there are fewer products than fit in a row
  return (
    <div className={`collection collection--${collection.slug}`} style={{ "--count": products.length } as CSSProperties}>
      {hasSnow(collection) && <SnowBackground />}
      <Link href="/shop">&larr; Back to shop</Link>
      <header className="collection__header">
        <h1>{collection.name}</h1>
        <p>{collection.description}</p>
      </header>
      {allSold && (
        <div className="sold-out-note">
          <p className="sold-out-note__message">Every piece in this collection has found a home.</p>
          {waitlist && <WaitlistForm collection={collection.slug} />}
        </div>
      )}
      <SortedProductList products={products} />
      {waitlist && !allSold && <WaitlistForm collection={collection.slug} heading="More products coming soon" />}
    </div>
  );
}
