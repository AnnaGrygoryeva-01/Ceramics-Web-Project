import Link from "next/link";
import type { OrderSummary } from "@/server/ports/shop-records";
import { formatDateTime, formatPrice, STATUS_LABELS } from "./format";
import { adminHref } from "./session";

export default function OrdersTable({ orders }: { orders: OrderSummary[] }) {
  if (orders.length === 0) return <p className="admin-muted">No orders here yet.</p>;
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Customer</th>
            <th>Status</th>
            <th className="number">Items</th>
            <th className="number">Total</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <Link href={adminHref(`/orders/${order.id}`)}>{formatDateTime(order.paidAt ?? order.createdAt)}</Link>
              </td>
              <td>
                {order.customerName ?? <span className="admin-muted">Not paid yet</span>}
                {order.customerEmail && <div className="admin-muted">{order.customerEmail}</div>}
              </td>
              <td>
                <span className={`admin-status admin-status--${order.status}`}>{STATUS_LABELS[order.status]}</span>
              </td>
              <td className="number">{order.itemCount}</td>
              <td className="number">{formatPrice(order.totalPence)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
