import Link from "next/link";
import { productUrl, type Product } from "@/lib/products";
import { PieceChoiceProvider } from "./PieceChoice";
import ProductPhotos from "./ProductPhotos";
import ProductPrice from "./ProductPrice";
import SoldOutLabel from "./SoldOutLabel";

// Photo, name and price, linking to the product's page, where it's added to the
// cart. A sold out product says so on its photo.
export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <PieceChoiceProvider>
        <div className="product-card__photo">
          <ProductPhotos
            product={product}
            href={productUrl(product)}
            sizes="(max-width: 560px) 50vw, (max-width: 760px) 50vw, (max-width: 1100px) 33vw, 260px"
          />
          <SoldOutLabel product={product} />
        </div>
        {/* h2: the next level under the page's h1, so headings don't skip a level */}
        <h2 className="product-card__name">
          <Link href={productUrl(product)} prefetch>{product.name}</Link>
        </h2>
        <ProductPrice product={product} className="product-card__price" />
      </PieceChoiceProvider>
    </article>
  );
}
