import type { OrderStatus } from "../domain/order";

export type OrderSummary = {
  id: string;
  status: OrderStatus;
  createdAt: Date;
  paidAt?: Date;
  customerName?: string;
  customerEmail?: string;
  totalPence: number;
  itemCount: number; // Pieces, counting quantities
};

export type OrderLine = {
  productSlug: string;
  productName: string;
  unitPricePence: number;
  quantity: number;
  picks: string[]; // e.g. ["Small", "Large"] for a set, ["No. 2"] for a piece
};

export type OrderDetail = OrderSummary & {
  shippingPence?: number;
  address?: { line1: string; line2?: string; city: string; postcode: string; country: string };
  stripeCheckoutId?: string;
  lines: OrderLine[];
};

export type CustomerSummary = {
  email: string;
  name?: string;
  orders: number;
  spentPence: number;
  lastOrderAt: Date;
};

export type WaitlistSignup = {
  email: string;
  collection: string;
  promoEmails: boolean;
  promoConsentAt?: Date;
  createdAt: Date;
};

// What the admin pages read about orders, customers and the waitlist. Separate
// from the OrderStore that checkout uses, so the admin can't change how orders
// are placed or paid.
export interface ShopRecords {
  listOrders(filter?: { status?: OrderStatus }): Promise<OrderSummary[]>; // Newest first
  getOrder(id: string): Promise<OrderDetail | null>;
  // Only a paid order can be marked shipped. False if it wasn't paid.
  markShipped(id: string): Promise<boolean>;
  // People who've paid for something, by email, most recent first
  listCustomers(): Promise<CustomerSummary[]>;
  listWaitlist(): Promise<WaitlistSignup[]>; // Newest first
}
