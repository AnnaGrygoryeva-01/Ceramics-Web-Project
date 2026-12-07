export type Collection = {
  slug: string
  name: string
  description: string
  image?: string // Card photo on the Shop page, a path inside /public
  comingSoon?: boolean // Its page says "Coming soon" and its products aren't sold yet
  waitlist?: boolean // Its page ends with "More coming soon, join the waitlist"
}

// Whether a collection's page asks people to join its waitlist: a collection
// that's coming soon always does
export const hasWaitlist = (collection: Collection) => !!(collection.comingSoon || collection.waitlist)

// Lets the customer pick other products several times, e.g. the size of each
// brush in a set. Such a product has no stock of its own: each pick uses up the
// stock of the product it names. One-of-a-kind pieces work the same way with a
// single pick: "Piece" -> { "No. 1": "bow-ornament-01", ... }, where each piece
// is a hidden product with its own photo and stock.
export type ProductOptions = {
  label: string // Each pick is shown as "Brush 1", "Brush 2", ...
  count: number // How many picks
  values: Record<string, string> // Name shown -> slug of the product it uses up
}

export type Product = {
  slug: string
  collection: string // Collection slug
  name: string
  price: number // in pence (4800 = £48.00)
  description: string
  size?: string // e.g. "6 × 7 cm"
  stock?: number // Not set for products with options, see ProductOptions
  image?: string // Path inside /public, e.g. "/products/brushes/brush-set.jpg"
  alt?: string // What the photo shows, for screen readers; the name is used if missing
  photos?: ProductPhoto[] // More photos, after the main one (or the pieces') on its page
  options?: ProductOptions
  hidden?: boolean // A piece of another product, not listed on its own
}

// One of a product's extra photos: a path inside /public or an uploaded /media
// photo, and what it shows
export type ProductPhoto = { image: string; alt: string }

// How the catalogue is stored (the database tables, and the JSON files in
// src/data they were first imported from): each collection's products, in the
// order they're shown. A product has its own stock, or options (a set that uses
// up the stock of the products picked for it), or variants: one-of-a-kind pieces
// with a photo, stock and price each, which the customer picks from. A product
// whose variants all have a price needs none of its own.
export type ProductFileEntry = {
  slug: string
  name: string
  price?: number // in pence. The variants' price when they don't have their own
  description: string
  size?: string // e.g. "6 × 7 cm"
  image?: string
  alt?: string // What the photo shows, for screen readers
  photos?: ProductPhoto[] // More photos of the product, each with its own alt text
  stock?: number
  options?: ProductOptions
  variants?: {
    slug: string
    label: string
    price?: number
    size?: string
    image?: string
    alt?: string
    stock: number
  }[]
}

export type CatalogueFiles = {
  collections: Collection[]
  products: Record<string, ProductFileEntry[]> // Collection slug -> its file
}

// What one costs with these picks: the picked piece's own price for a product
// with pieces, else the product's (a set has one price, whatever is picked)
export function unitPrice(product: Product, choices: string[], getProduct: (slug: string) => Product | undefined) {
  if (product.options?.count !== 1) return product.price
  return getProduct(product.options.values[choices[0]])?.price ?? product.price
}
