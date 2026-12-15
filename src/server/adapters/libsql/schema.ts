import { blob, foreignKey, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { ORDER_STATUSES } from "../../domain/order";

// Don't add check() constraints. drizzle-kit 0.31.11 attaches every table's checks
// to all tables when reading the database, so a single check makes each
// `db:push` drop and rebuild every table. Rules live in the application instead.
//
// Foreign keys never cascade on delete, so a table rebuild can't wipe the rows
// pointing at it.

// Orders name products by slug, copying the name and price they need to keep, so
// editing or deleting a product never changes an order.

export const orders = sqliteTable("orders", {
  id: text().primaryKey(), // UUID
  status: text({ enum: ORDER_STATUSES }).notNull().default("pending"),
  // The customer and address come from Stripe once the order is paid, so they're
  // empty until then
  customerName: text("customer_name"),
  customerEmail: text("customer_email"),
  addressLine1: text("address_line1"),
  addressLine2: text("address_line2"),
  city: text(),
  postcode: text(),
  country: text(),
  // The items when the order is placed, and items plus delivery once it's paid
  totalPence: integer("total_pence").notNull(),
  shippingPence: integer("shipping_pence"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  paidAt: integer("paid_at", { mode: "timestamp_ms" }),
  stripeCheckoutId: text("stripe_checkout_id"), // The Stripe Checkout Session, to look the payment up in Stripe
});

export const orderItems = sqliteTable(
  "order_items",
  {
    orderId: text("order_id").notNull().references(() => orders.id),
    lineNo: integer("line_no").notNull(),
    productSlug: text("product_slug").notNull(),
    productName: text("product_name").notNull(),
    unitPricePence: integer("unit_price_pence").notNull(),
    quantity: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.orderId, t.lineNo] })],
);

export const orderItemPicks = sqliteTable(
  "order_item_picks",
  {
    orderId: text("order_id").notNull(),
    lineNo: integer("line_no").notNull(),
    pickNo: integer("pick_no").notNull(),
    choice: text().notNull(),
    productSlug: text("product_slug").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.orderId, t.lineNo, t.pickNo] }),
    foreignKey({ columns: [t.orderId, t.lineNo], foreignColumns: [orderItems.orderId, orderItems.lineNo] }),
  ],
);

// People who asked to hear when more of a collection's pieces are ready (the
// waitlist on a collection page). One row per email and collection: joining the
// same list again only adds consent to promo emails, never takes it away (that's
// for an unsubscribe).
export const waitlist = sqliteTable(
  "waitlist",
  {
    email: text().notNull(), // Lower-cased, so the same address can't sign up twice
    collection: text().notNull(), // Collection slug
    // Ticked "send me news and offers": promo emails, beyond the waitlist's own
    promoEmails: integer("promo_emails", { mode: "boolean" }).notNull().default(false),
    promoConsentAt: integer("promo_consent_at", { mode: "timestamp_ms" }), // When they ticked it
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.email, t.collection] })],
);

// The catalogue, edited in the admin pages. Laid out like the old JSON files
// (see ProductFileEntry), which `npm run db:import` copies in once. Rows keep
// their order with `position`.
export const collections = sqliteTable("collections", {
  slug: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  image: text(), // Card photo on the Shop page
  comingSoon: integer("coming_soon", { mode: "boolean" }).notNull().default(false),
  waitlist: integer({ mode: "boolean" }).notNull().default(false),
  position: integer().notNull(),
});

// A product has its own stock, or options (a set using up other products'
// stock, kept as JSON), or pieces (product_pieces)
export const products = sqliteTable("products", {
  slug: text().primaryKey(),
  collection: text().notNull().references(() => collections.slug),
  name: text().notNull(),
  price: integer(), // In pence. Not set when every piece has its own price
  description: text().notNull(),
  size: text(),
  image: text(),
  alt: text(),
  stock: integer(),
  options: text({ mode: "json" }).$type<{ label: string; count: number; values: Record<string, string> }>(),
  photos: text({ mode: "json" }).$type<{ image: string; alt: string }[]>(), // More photos, after the main one
  // Material, technique and finish (see ProductDetails)
  details: text({ mode: "json" }).$type<{ material?: string; technique?: string[]; finish?: string }>(),
  position: integer().notNull(),
});

// One-of-a-kind pieces of a product, each with its own photo and stock
export const productPieces = sqliteTable("product_pieces", {
  slug: text().primaryKey(),
  product: text().notNull().references(() => products.slug),
  label: text().notNull(), // e.g. "No. 2"
  price: integer(),
  size: text(),
  image: text(),
  alt: text(),
  stock: integer().notNull(),
  position: integer().notNull(),
});

// Photos uploaded in the admin pages, served at /media/<id>.jpg. Stored here as
// the server's own disk is replaced on every deploy. Shrunk on upload.
export const media = sqliteTable("media", {
  id: text().primaryKey(),
  contentType: text("content_type").notNull(),
  data: blob({ mode: "buffer" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
