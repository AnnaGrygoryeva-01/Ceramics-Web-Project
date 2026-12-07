import "server-only";
import { cacheTag } from "next/cache";
import shippingRates from "@/data/shipping.json";
import { createJsonCatalogueReader } from "./adapters/json/catalogue-reader";
import { createCatalogueStore, createMediaStore } from "./adapters/libsql/catalogue-store";
import { createDatabase } from "./adapters/libsql/client";
import { createOrderStore } from "./adapters/libsql/order-store";
import { createShopRecords } from "./adapters/libsql/shop-records";
import { createWaitlistStore } from "./adapters/libsql/waitlist-store";
import { createResendMailer } from "./adapters/resend/mailer";
import { oneClickUnsubscribeUrl, unsubscribeUrl } from "./application/unsubscribe";
import { CONTACT_EMAIL } from "@/lib/contact";
import { createStripeGateway } from "./adapters/stripe/payment-gateway";
import type { CatalogueReader } from "./ports/catalogue";

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

let database: ReturnType<typeof createDatabase> | undefined;

function getDatabase() {
  database ??= createDatabase({ url: required("DATABASE_URL"), authToken: process.env.DATABASE_TOKEN || undefined });
  return database;
}

let catalogueStore: ReturnType<typeof createCatalogueStore> | undefined;

// Where the catalogue is kept and edited (the admin pages write here)
export function getCatalogueStore() {
  catalogueStore ??= createCatalogueStore(getDatabase());
  return catalogueStore;
}

// Photos uploaded in the admin pages
export function getMediaStore() {
  return createMediaStore(getDatabase());
}

// Cached catalogue data carries this tag. Admin saves refresh it (updateTag),
// so the shop shows a change on the next request.
export const CATALOGUE_TAG = "catalogue";

// The whole catalogue, read from the database once and then cached: it's small,
// and changes only when edited in the admin pages
async function loadCatalogue() {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  return getCatalogueStore().load();
}

const reader = async () => createJsonCatalogueReader(await loadCatalogue());

// How the shop reads the catalogue. The same logic as when it lived in JSON
// files: the stored entries become products, sets and one-of-a-kind pieces.
export const catalogueReader: CatalogueReader = {
  listCollections: async () => (await reader()).listCollections(),
  getCollection: async (slug) => (await reader()).getCollection(slug),
  listProducts: async (filter) => (await reader()).listProducts(filter),
  getProduct: async (slug) => (await reader()).getProduct(slug),
};

// Orders, customers and the waitlist, as the admin pages see them
export function getShopRecords() {
  return createShopRecords(getDatabase());
}

let orderStore: ReturnType<typeof createOrderStore> | undefined;

// Orders, and the stock they hold. On its own so the shop pages can show stock
// without Stripe's keys.
export function getOrderStore() {
  orderStore ??= createOrderStore(getDatabase());
  return orderStore;
}

// Emails to customers, from Resend. Null without RESEND_API_KEY, so the site still
// works (nothing is emailed). Resend's test sender only delivers to the Resend
// account's own address: set CONTACT_FROM once the shop's domain is verified.
// Also null without UNSUBSCRIBE_SECRET: every email carries an unsubscribe link,
// and those can't be made without it.
export function getMailer() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!process.env.UNSUBSCRIBE_SECRET) {
    console.error("UNSUBSCRIBE_SECRET is not set, so no emails are sent");
    return null;
  }
  return createResendMailer({
    apiKey,
    from: process.env.CONTACT_FROM || "Anna Gry Ceramics <onboarding@resend.dev>",
  });
}

// How emails to customers sign off and where replies go
export const shopDetails = {
  name: "Anna Gry Ceramics",
  url: process.env.SITE_URL || "https://annagryceramics.com",
  replyTo: CONTACT_EMAIL,
};

// Signs unsubscribe links. Changing it makes the links in emails already sent stop working.
export const getUnsubscribeSecret = () => required("UNSUBSCRIBE_SECRET");

export function unsubscribeLinks(email: string) {
  const secret = getUnsubscribeSecret();
  return {
    page: unsubscribeUrl(shopDetails.url, secret, email),
    oneClick: oneClickUnsubscribeUrl(shopDetails.url, secret, email),
  };
}

let waitlistStore: ReturnType<typeof createWaitlistStore> | undefined;

// Emails of people waiting for a collection's pieces
export function getWaitlistStore() {
  waitlistStore ??= createWaitlistStore(getDatabase());
  return waitlistStore;
}

function createServices() {
  const payments = createStripeGateway({
    secretKey: required("STRIPE_SECRET_KEY"),
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || undefined,
  });
  const publishableKey = required("STRIPE_PUBLISHABLE_KEY");
  return { catalogueReader, orderStore: getOrderStore(), payments, shippingRates, publishableKey };
}

let services: ReturnType<typeof createServices> | undefined;

// Plugs the adapters into the ports. Reads env on first use rather than on
// import, so `next build` works without a database or Stripe keys.
export function getServices() {
  services ??= createServices();
  return services;
}
