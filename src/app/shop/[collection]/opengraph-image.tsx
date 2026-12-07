import { catalogueReader } from "@/server/composition";
import { renderShareCard, shareCardSize, shareCardType, shorten } from "@/server/og/share-card";

type Params = { collection: string };

// A fixed description, as this is set up while the site is built, when the
// catalogue (in the database) can't be read. The page's own title and
// description go alongside it in the preview.
export const alt = "A collection from Anna Gry Ceramics";
export const size = shareCardSize;
export const contentType = shareCardType;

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
