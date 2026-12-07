import type { OrderStatus } from "@/server/domain/order";

export { formatPrice } from "@/lib/products";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });

export const formatDateTime = (d: Date) => dateTime.format(d);
export const formatDate = (d: Date) => date.format(d);

// How each status reads in the admin: paid means it's waiting to be posted
export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Checkout not finished",
  paid: "Paid, to post",
  shipped: "Shipped",
  cancelled: "Cancelled",
};
