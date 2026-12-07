import { catalogueReader } from "@/server/composition";
import { renderShareCard, shareCardSize, shareCardType, shorten } from "@/server/og/share-card";

type Params = { collection: string };

// One picture per collection page, described by the collection's name
export async function generateImageMetadata({ params }: { params: Params | Promise<Params> }) {
  const collection = await catalogueReader.getCollection((await params).collection);
  return [
    {
      id: "card",
      alt: collection ? `${collection.name} from Anna Gry Ceramics` : "Anna Gry Ceramics",
      size: shareCardSize,
      contentType: shareCardType,
    },
  ];
}

// The collection's photo, name and description. Its product pages have their own.
export default async function Image({ params }: { params: Promise<Params> }) {
  const collection = await catalogueReader.getCollection((await params).collection);
  if (!collection) return new Response("Not found", { status: 404 });
  return renderShareCard({
    photos: collection.image ? [collection.image] : [],
    title: collection.name,
    lines: [collection.comingSoon ? "Coming soon" : shorten(collection.description, 120)],
  });
}
