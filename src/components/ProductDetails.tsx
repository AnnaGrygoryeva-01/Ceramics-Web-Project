import type { ReactNode } from "react";
import { defaultDetails, formatTechnique, type Product } from "@/lib/products";

// "Details" on a product's page: what it's made of, how, its finish, then the
// size (passed in, as a piece's own size depends on the piece picked). A ceramic
// product without details of its own shows the usual ones (see defaultDetails).
// Without any details, only the size shows, as before.
export default function ProductDetails({ product, size }: { product: Product; size: ReactNode }) {
  const details = product.details ?? defaultDetails(product.collection);
  const lines = [
    { label: "Material", value: details?.material },
    { label: "Technique", value: details?.technique?.length ? formatTechnique(details.technique) : undefined },
    { label: "Finish", value: details?.finish },
  ].filter((line) => line.value);
  if (lines.length === 0) return size;

  return (
    <section className="product-details" aria-labelledby="product-details-heading">
      <h2 id="product-details-heading">Details</h2>
      {lines.map(({ label, value }) => (
        <p key={label}>
          {label}: {value}
        </p>
      ))}
      {size}
    </section>
  );
}
