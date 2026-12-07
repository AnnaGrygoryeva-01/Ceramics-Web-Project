import type { Product } from "@/lib/products";
import PhotoOrPlaceholder from "./PhotoOrPlaceholder";

type Props = {
  product: Product;
  sizes: string;
  className?: string;
  priority?: boolean;
  sold?: boolean; // Labels the photo "Sold", like a sold piece in a carousel
};

// Product photo in a fixed square frame, so photos of different shapes line up.
// The whole photo shows, never cropped. Products without a photo get the placeholder.
export default function ProductImage({ product, sizes, className, priority, sold }: Props) {
  return (
    <div className={["product-image", className].filter(Boolean).join(" ")}>
      <PhotoOrPlaceholder src={product.image} alt={product.alt ?? product.name} sizes={sizes} priority={priority} />
      {sold && <span className="carousel__sold">Sold</span>}
    </div>
  );
}
