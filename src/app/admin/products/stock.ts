import type { ProductFileEntry } from "@/server/domain/catalogue";
import type { StockLimits } from "@/server/domain/order";

// The catalogue stores how many of each were made; the shop shows that less
// what orders hold (sold, or in someone's checkout). The admin shows and takes
// what's left, the number that matters when editing, so these convert between
// the two using what orders hold.
const shift = (entry: ProductFileEntry, held: StockLimits, sign: 1 | -1): ProductFileEntry => ({
  ...entry,
  ...(entry.stock !== undefined && { stock: Math.max(0, entry.stock + sign * (held[entry.slug] ?? 0)) }),
  ...(entry.variants && {
    variants: entry.variants.map((v) => ({ ...v, stock: Math.max(0, v.stock + sign * (held[v.slug] ?? 0)) })),
  }),
});

export const toLeft = (entry: ProductFileEntry, held: StockLimits) => shift(entry, held, -1);
export const toMade = (entry: ProductFileEntry, held: StockLimits) => shift(entry, held, 1);
