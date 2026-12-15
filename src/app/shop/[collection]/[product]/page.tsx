import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AddToCartButton from "@/components/AddToCartButton";
import { PieceChoiceProvider } from "@/components/PieceChoice";
import ProductPhotos from "@/components/ProductPhotos";
import ProductDetails from "@/components/ProductDetails";
import ProductPrice from "@/components/ProductPrice";
import ProductSize from "@/components/ProductSize";
import SnowBackground from "@/components/SnowBackground";
import { hasSnow } from "@/lib/products";
import { sharedOpenGraph } from "@/lib/site";
import { getCatalogue } from "@/server/catalogue";

export async function generateMetadata({
  params,
}: PageProps<"/shop/[collection]/[product]">): Promise<Metadata> {
  const { collection: collectionSlug, product: productSlug } = await params;
  const catalogue = await getCatalogue();
  const [product, collection] = await Promise.all([
    catalogue.getProduct(productSlug),
    catalogue.getCollection(collectionSlug),
  ]);
  // The same checks as the page, so a product that isn't shown doesn't leak its name
  if (!product || product.hidden || !collection || collection.comingSoon || product.collection !== collection.slug) {
    return { title: "Not found" };
  }
  // The share picture comes from opengraph-image.tsx beside this page
  return {
    title: product.name,
    description: product.description,
    openGraph: { ...sharedOpenGraph, title: product.name, description: product.description },
  };
}

// Reading the URL (params) and the catalogue has to happen inside <Suspense> so
// navigations can start instantly. Links here use `prefetch`, so the content is
// usually ready before the click.
export default function ProductPage({ params }: PageProps<"/shop/[collection]/[product]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: Pick<PageProps<"/shop/[collection]/[product]">, "params">) {
  const { collection: collectionSlug, product: productSlug } = await params;
  const catalogue = await getCatalogue();
  const [product, collection] = await Promise.all([
    catalogue.getProduct(productSlug),
    catalogue.getCollection(collectionSlug),
  ]);
  // A piece is reached through its product's page
  if (!product || product.hidden || !collection || product.collection !== collection.slug) notFound();
  // Its collection isn't open yet
  if (collection.comingSoon) notFound();

  return (
    <article className="product-page">
      {hasSnow(collection) && <SnowBackground />}
      <Link href={`/shop/${collection.slug}`} prefetch>&larr; Back to {collection.name}</Link>
      {/* Photos on the left, the rest on the right; one above the other on phones.
          In the middle of the page, below the back link (see .product-page) */}
      <div className="product">
        <PieceChoiceProvider>
          <div className="product__photos">
            <ProductPhotos product={product} sizes="(max-width: 700px) 100vw, 420px" priority enlarge morePhotos />
          </div>
          <div className="product__details">
            <h1>{product.name}</h1>
            <ProductPrice product={product} className="product__price" />
            <p>{product.description}</p>
            {/* Sets and pieces have no stock of their own, it depends on what's picked.
                Stock is only mentioned when it's the last one. */}
            {!product.options && product.stock === 1 && <p>1 left in stock</p>}
            <AddToCartButton product={product} />
            <ProductDetails product={product} size={<ProductSize product={product} />} />
          </div>
        </PieceChoiceProvider>
      </div>
    </article>
  );
}
