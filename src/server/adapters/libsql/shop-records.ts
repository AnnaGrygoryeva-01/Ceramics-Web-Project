import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { OrderDetail, OrderSummary, ShopRecords } from "../../ports/shop-records";
import type { Database } from "./client";
import { orderItemPicks, orderItems, orders, waitlist } from "./schema";

const optional = <T>(value: T | null) => value ?? undefined;

type OrderRow = typeof orders.$inferSelect;

function summary(row: OrderRow, itemCount: number): OrderSummary {
  return {
    id: row.id,
    status: row.status,
    createdAt: row.createdAt,
    paidAt: optional(row.paidAt),
    customerName: optional(row.customerName),
    customerEmail: optional(row.customerEmail),
    totalPence: row.totalPence,
    itemCount,
  };
}

export function createShopRecords(db: Database): ShopRecords {
  // Pieces in each order, counting quantities
  async function itemCounts(ids: string[]) {
    if (ids.length === 0) return new Map<string, number>();
    const rows = await db
      .select({ orderId: orderItems.orderId, quantity: orderItems.quantity })
      .from(orderItems)
      .where(inArray(orderItems.orderId, ids));
    const counts = new Map<string, number>();
    for (const { orderId, quantity } of rows) counts.set(orderId, (counts.get(orderId) ?? 0) + quantity);
    return counts;
  }

  return {
    async listOrders(filter) {
      const rows = await db
        .select()
        .from(orders)
        .where(filter?.status ? eq(orders.status, filter.status) : undefined)
        .orderBy(desc(orders.createdAt));
      const counts = await itemCounts(rows.map((r) => r.id));
      return rows.map((row) => summary(row, counts.get(row.id) ?? 0));
    },

    async getOrder(id) {
      const [row] = await db.select().from(orders).where(eq(orders.id, id));
      if (!row) return null;
      const [lines, picks] = await Promise.all([
        db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.lineNo)),
        db.select().from(orderItemPicks).where(eq(orderItemPicks.orderId, id)).orderBy(asc(orderItemPicks.pickNo)),
      ]);
      const detail: OrderDetail = {
        ...summary(row, lines.reduce((sum, l) => sum + l.quantity, 0)),
        shippingPence: optional(row.shippingPence),
        stripeCheckoutId: optional(row.stripeCheckoutId),
        address: row.addressLine1
          ? {
              line1: row.addressLine1,
              line2: optional(row.addressLine2),
              city: row.city ?? "",
              postcode: row.postcode ?? "",
              country: row.country ?? "",
            }
          : undefined,
        lines: lines.map((l) => ({
          productSlug: l.productSlug,
          productName: l.productName,
          unitPricePence: l.unitPricePence,
          quantity: l.quantity,
          picks: picks.filter((p) => p.lineNo === l.lineNo).map((p) => p.choice),
        })),
      };
      return detail;
    },

    async markShipped(id) {
      const result = await db
        .update(orders)
        .set({ status: "shipped" })
        .where(and(eq(orders.id, id), eq(orders.status, "paid")));
      return result.rowsAffected > 0;
    },

    async listCustomers() {
      const rows = await db
        .select()
        .from(orders)
        .where(inArray(orders.status, ["paid", "shipped"]))
        .orderBy(desc(orders.createdAt));
      const byEmail = new Map<string, { email: string; name?: string; orders: number; spentPence: number; lastOrderAt: Date }>();
      for (const row of rows) {
        if (!row.customerEmail) continue;
        const key = row.customerEmail.toLowerCase();
        const customer = byEmail.get(key);
        if (customer) {
          customer.orders += 1;
          customer.spentPence += row.totalPence;
        } else {
          // Rows come newest first, so this is their latest name and order
          byEmail.set(key, {
            email: key,
            name: optional(row.customerName),
            orders: 1,
            spentPence: row.totalPence,
            lastOrderAt: row.paidAt ?? row.createdAt,
          });
        }
      }
      return [...byEmail.values()];
    },

    async listWaitlist() {
      const rows = await db.select().from(waitlist).orderBy(desc(waitlist.createdAt));
      return rows.map((r) => ({
        email: r.email,
        collection: r.collection,
        promoEmails: r.promoEmails,
        promoConsentAt: optional(r.promoConsentAt),
        createdAt: r.createdAt,
      }));
    },
  };
}
