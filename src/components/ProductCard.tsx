import Link from "next/link";
import { productUrl, type Product } from "@/lib/products";
import AddToCartButton from "./AddToCartButton";
import { PieceChoiceProvider } from "./PieceChoice";
import ProductPhotos from "./ProductPhotos";
import ProductPrice from "./ProductPrice";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <PieceChoiceProvider>
        <ProductPhotos
          product={product}
          href={productUrl(product)}
          sizes="(max-width: 560px) 320px, (max-width: 760px) 50vw, (max-width: 1100px) 33vw, 260px"
        />
        {/* h2: the next level under the page's h1, so headings don't skip a level */}
        <h2 className="product-card__name">
          <Link href={productUrl(product)} prefetch>{product.name}</Link>
        </h2>
        <ProductPrice product={product} className="product-card__price" />
        {/* The photos pick the piece: swipe or use the arrows */}
        <AddToCartButton product={product} piecePicker={false} />
      </PieceChoiceProvider>
    </article>
  );
}
