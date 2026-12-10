import Link from "next/link";
import { formatPrice, type Collection, type Product } from "@/lib/products";
import PhotoOrPlaceholder from "./PhotoOrPlaceholder";

// Stands in for a whole collection in Shop All (e.g. the brushes, which have
// their own page): its photo, name and lowest price, linking to that page.
// Laid out like a ProductCard so it sits in the same grid.
export default function CollectionTeaserCard({ collection, products }: { collection: Collection; products: Product[] }) {
  const href = `/shop/${collection.slug}`;
  const from = Math.min(...products.map((p) => p.price));
  return (
    <article className="product-card">
      {/* The name below is the link for keyboards and screen readers */}
      <Link href={href} prefetch tabIndex={-1} aria-hidden="true">
        <div className="product-image product-image--fill">
          <PhotoOrPlaceholder
            src={collection.image}
            alt=""
            sizes="(max-width: 560px) 320px, (max-width: 760px) 50vw, (max-width: 1100px) 33vw, 260px"
          />
        </div>
      </Link>
      <h2 className="product-card__name">
        <Link href={href} prefetch>{collection.name}</Link>
      </h2>
      {products.length > 0 && <p className="product-card__price">From {formatPrice(from)}</p>}
      <Link href={href} prefetch className="button product-card__more" aria-label={`See more ${collection.name}`}>
        See more
      </Link>
    </article>
  );
}
