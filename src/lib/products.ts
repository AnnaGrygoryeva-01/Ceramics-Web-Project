import type { Collection, Product } from '@/server/domain/catalogue'

export type { Collection, Product, ProductDetails, ProductOptions } from '@/server/domain/catalogue'
export { defaultDetails, formatTechnique, hasWaitlist, unitPrice } from '@/server/domain/catalogue'

// Collections shown as one card linking to their own page (on Shop All and in
// search results), rather than every product, because their products are
// variations of one thing (brush sizes, sets)
export const AS_ONE_CARD = ['brushes']

// Visual effects are the frontend's business, so this isn't in the product files
const SNOW_COLLECTIONS = ['christmas-collection']

export function hasSnow (collection: Collection) {
  return SNOW_COLLECTIONS.includes(collection.slug)
}

export function productUrl (product: Product) {
  return `/shop/${product.collection}/${product.slug}`
}

export function formatPrice (pence: number) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP'
  }).format(pence / 100)
}
