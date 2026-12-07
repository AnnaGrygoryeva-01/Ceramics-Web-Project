import { catalogueReader } from "@/server/composition";
import { renderShareCard, shareCardSize, shareCardType } from "@/server/og/share-card";

// The picture shown when the site, or any page without its own, is shared
export const alt = "Anna Gry Ceramics: hand-painted ceramics and Petrykivka brushes";
export const size = shareCardSize;
export const contentType = shareCardType;

export default async function Image() {
  const collections = await catalogueReader.listCollections();
  return renderShareCard({
    photos: collections.flatMap((c) => (c.image ? [c.image] : [])),
    title: "Anna Gry Ceramics",
    lines: ["Hand-painted ceramics and traditional Petrykivka brushes"],
  });
}
