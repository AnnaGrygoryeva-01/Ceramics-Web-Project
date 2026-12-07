import { formatPrice } from "@/lib/products";
import { catalogueReader } from "@/server/composition";
import { renderShareCard, shareCardSize, shareCardType, shorten } from "@/server/og/share-card";

type Params = { collection: string; product: string };

// The product, or null for one that has no page of its own (a piece, a product
// of another collection, or a collection that isn't open yet)
async function findProduct({ collection, product: slug }: Params) {
  const [product, owner] = await Promise.all([catalogueReader.getProduct(slug), catalogueReader.getCollection(collection)]);
  if (!product || product.hidden || !owner || owner.comingSoon || product.collection !== owner.slug) return null;
  return product;
}

export async function generateImageMetadata({ params }: { params: Params | Promise<Params> }) {
  const product = await findProduct(await params);
  return [
    {
      id: "card",
      alt: product ? (product.alt ?? product.name) : "Anna Gry Ceramics",
      size: shareCardSize,
      contentType: shareCardType,
    },
  ];
}

// The product's photo, name and price. Pieces of one design can differ in
// price, so then it's "From" the cheapest (the product's own price).
export default async function Image({ params }: { params: Promise<Params> }) {
  const product = await findProduct(await params);
  if (!product) return new Response("Not found", { status: 404 });

  const { options } = product;
  let priceLine = formatPrice(product.price);
  if (options?.count === 1) {
    const pieces = await Promise.all(Object.values(options.values).map((slug) => catalogueReader.getProduct(slug)));
    if (pieces.some((piece) => piece && piece.price !== product.price)) priceLine = `From ${priceLine}`;
  }
  return renderShareCard({
    photos: product.image ? [product.image] : [],
    title: product.name,
    lines: [priceLine, shorten(product.description, 80)],
  });
}
