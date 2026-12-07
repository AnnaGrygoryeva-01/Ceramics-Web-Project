import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getShopRecords } from "@/server/composition";
import { formatDateTime, formatPrice, STATUS_LABELS } from "../../format";
import { adminHref, requireAdmin } from "../../session";
import { markShippedAction } from "../actions";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Order params={params} />
    </Suspense>
  );
}

async function Order({ params }: Pick<PageProps<"/admin/orders/[id]">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const order = await getShopRecords().getOrder(id);
  if (!order) notFound();

  const itemsTotal = order.lines.reduce((sum, l) => sum + l.unitPricePence * l.quantity, 0);
  const { address } = order;

  return (
    <>
      <p>
        <Link href={adminHref("/orders")}>&larr; All orders</Link>
      </p>
      <h1>Order from {formatDateTime(order.paidAt ?? order.createdAt)}</h1>
      <div className="admin-toolbar">
        <span className={`admin-status admin-status--${order.status}`}>{STATUS_LABELS[order.status]}</span>
        {order.status === "paid" && (
          <form action={markShippedAction}>
            <input type="hidden" name="id" value={order.id} />
            <button type="submit" className="button">
              Mark as shipped
            </button>
          </form>
        )}
      </div>

      <div className="admin-columns">
        <section>
          <h2>Customer</h2>
          {order.customerEmail ? (
            <p>
              {order.customerName}
              <br />
              <a href={`mailto:${order.customerEmail}`}>{order.customerEmail}</a>
            </p>
          ) : (
            <p className="admin-muted">Not known until they pay.</p>
          )}
        </section>
        <section>
          <h2>Delivery address</h2>
          {address ? (
            <p>
              {order.customerName}
              <br />
              {address.line1}
              <br />
              {address.line2 && (
                <>
                  {address.line2}
                  <br />
                </>
              )}
              {address.city}
              <br />
              {address.postcode}
              <br />
              {address.country}
            </p>
          ) : (
            <p className="admin-muted">Not known until they pay.</p>
          )}
        </section>
      </div>

      <h2>Items</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th className="number">Price</th>
              <th className="number">Qty</th>
              <th className="number">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line, i) => (
              <tr key={i}>
                <td>
                  {line.productName}
                  {line.picks.length > 0 && <div className="admin-muted">{line.picks.join(", ")}</div>}
                </td>
                <td className="number">{formatPrice(line.unitPricePence)}</td>
                <td className="number">{line.quantity}</td>
                <td className="number">{formatPrice(line.unitPricePence * line.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>Items</td>
              <td className="number">{formatPrice(itemsTotal)}</td>
            </tr>
            {order.shippingPence !== undefined && (
              <tr>
                <td colSpan={3}>Delivery</td>
                <td className="number">{order.shippingPence === 0 ? "Free" : formatPrice(order.shippingPence)}</td>
              </tr>
            )}
            <tr>
              <th colSpan={3}>Total {order.status === "pending" && "(before delivery)"}</th>
              <th className="number">{formatPrice(order.totalPence)}</th>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="admin-muted">
        Order {order.id}
        {order.stripeCheckoutId && (
          <>
            {" · "}
            <a
              href={`https://dashboard.stripe.com/search?query=${encodeURIComponent(order.stripeCheckoutId)}`}
              target="_blank"
              rel="noopener"
            >
              Find the payment in Stripe ↗
            </a>
          </>
        )}
      </p>
    </>
  );
}
