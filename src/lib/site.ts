// The shop's name and address, for page titles and the links in shared previews
export const SITE_NAME = "Anna Gry Ceramics";
export const SITE_URL = process.env.SITE_URL || "https://annagryceramics.com";
export const SITE_DESCRIPTION =
  "Hand-painted ceramics and traditional Petrykivka brushes, made one at a time by Anna Grygoryeva in the UK.";

// Open Graph details every shared page has. A page that sets its own openGraph
// replaces the whole of its parent's, so it spreads these in first.
export const sharedOpenGraph = { siteName: SITE_NAME, locale: "en_GB", type: "website" } as const;
