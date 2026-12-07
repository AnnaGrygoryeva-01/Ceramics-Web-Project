import { afterEach, beforeEach, expect, test } from "vitest";
import { fixtureProducts } from "@/test/fixtures";
import { createTestDb } from "@/test/test-db";
import type { OrderRequestItem, Payment } from "../../domain/order";
import { priceOrder } from "../../domain/price-order";
import { createOrderStore } from "./order-store";
import { createShopRecords } from "./shop-records";
import { createWaitlistStore } from "./waitlist-store";

let testDb: Awaited<ReturnType<typeof createTestDb>>;
let orders: ReturnType<typeof createOrderStore>;
let records: ReturnType<typeof createShopRecords>;

beforeEach(async () => {
  testDb = await createTestDb();
  orders = createOrderStore(testDb.db);
  records = createShopRecords(testDb.db);
});
afterEach(() => testDb.cleanup());

const stock = { vase: 9, bowl: 9, "small-brush": 9, "large-brush": 9, "bauble-03": 9 };

async function place(items: OrderRequestItem[], createdAt: Date) {
  const priced = priceOrder({ items }, fixtureProducts);
  if (!priced.ok) throw new Error(priced.message);
  const order = { ...priced.order, id: crypto.randomUUID(), createdAt };
  await orders.place(order, stock);
  return order.id;
}

const payment = (name: string, email: string, total: number): Payment => ({
  customer: { name, email, address: { line1: "1 Kiln Lane", city: "Stoke", postcode: "ST1 1AA", country: "GB" } },
  shipping: 495,
  total,
});

test("orders newest first, with their item counts, filtered by status", async () => {
  const first = await place([{ slug: "vase", quantity: 2, choices: [] }], new Date("2026-12-01"));
  const second = await place([{ slug: "bowl", quantity: 1, choices: [] }], new Date("2026-12-02"));
  await orders.markPaid(first, payment("Ada Potter", "ada@example.com", 10095));

  const all = await records.listOrders();
  expect(all.map((o) => [o.id, o.status, o.itemCount])).toEqual([
    [second, "pending", 1],
    [first, "paid", 2],
  ]);
  expect((await records.listOrders({ status: "paid" })).map((o) => o.id)).toEqual([first]);
});

test("an order's details: customer, address, lines and what was picked", async () => {
  const id = await place(
    [
      { slug: "brush-set", quantity: 1, choices: ["Small", "Large"] },
      { slug: "bauble", quantity: 1, choices: ["No. 3"] },
    ],
    new Date("2026-12-01"),
  );
  await orders.markPaid(id, payment("Ada Potter", "ada@example.com", 8195));

  const order = await records.getOrder(id);
  expect(order).toMatchObject({
    status: "paid",
    customerName: "Ada Potter",
    customerEmail: "ada@example.com",
    shippingPence: 495,
    totalPence: 8195,
    address: { line1: "1 Kiln Lane", city: "Stoke", postcode: "ST1 1AA", country: "GB" },
    itemCount: 2,
  });
  expect(order!.lines.map((l) => [l.productSlug, l.quantity, l.picks])).toEqual([
    ["brush-set", 1, ["Small", "Large"]],
    ["bauble", 1, ["No. 3"]],
  ]);
  expect(await records.getOrder("nope")).toBeNull();
});

test("only a paid order can be marked shipped", async () => {
  const pending = await place([{ slug: "vase", quantity: 1, choices: [] }], new Date());
  expect(await records.markShipped(pending)).toBe(false);

  await orders.markPaid(pending, payment("Ada", "ada@example.com", 5295));
  expect(await records.markShipped(pending)).toBe(true);
  expect(await records.markShipped(pending)).toBe(false); // Already shipped
  expect((await records.getOrder(pending))!.status).toBe("shipped");
});

test("customers are people who paid, by email, with their totals", async () => {
  const a1 = await place([{ slug: "vase", quantity: 1, choices: [] }], new Date("2026-12-01"));
  const a2 = await place([{ slug: "bowl", quantity: 1, choices: [] }], new Date("2026-12-03"));
  const b = await place([{ slug: "bowl", quantity: 1, choices: [] }], new Date("2026-12-02"));
  await place([{ slug: "bowl", quantity: 1, choices: [] }], new Date("2026-12-04")); // Never paid
  await orders.markPaid(a1, payment("Ada", "ada@example.com", 5000));
  await orders.markPaid(a2, payment("Ada Potter", "ADA@example.com", 2000));
  await orders.markPaid(b, payment("Bo", "bo@example.com", 1995));

  expect((await records.listCustomers()).map((c) => [c.email, c.name, c.orders, c.spentPence])).toEqual([
    ["ada@example.com", "Ada Potter", 2, 7000],
    ["bo@example.com", "Bo", 1, 1995],
  ]);
});

test("waitlist signups, newest first, with promo consent", async () => {
  const waitlist = createWaitlistStore(testDb.db);
  await waitlist.join({ email: "ada@example.com", collection: "floral", promoEmails: true, at: new Date("2026-12-01") });
  await waitlist.join({ email: "bo@example.com", collection: "xmas", promoEmails: false, at: new Date("2026-12-02") });
  expect((await records.listWaitlist()).map((s) => [s.email, s.collection, s.promoEmails])).toEqual([
    ["bo@example.com", "xmas", false],
    ["ada@example.com", "floral", true],
  ]);
});
