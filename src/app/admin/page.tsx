import Link from "next/link";
import { Suspense } from "react";
import { getCatalogue } from "@/server/catalogue";
import { getShopRecords } from "@/server/composition";
import { formatPrice } from "./format";
import OrdersTable from "./OrdersTable";
import { adminHref, requireAdmin } from "./session";

export default function AdminHome() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await requireAdmin();
  const records = getShopRecords();
  const [orders, customers, waitlist, products] = await Promise.all([
    records.listOrders(),
    records.listCustomers(),
    records.listWaitlist(),
    (await getCatalogue()).listProducts(),
  ]);

  const toPost = orders.filter((o) => o.status === "paid").toReversed(); // Oldest first: post those first
  const now = new Date();
  const thisMonth = orders.filter(
    (o) =>
      (o.status === "paid" || o.status === "shipped") &&
      o.paidAt &&
      o.paidAt.getFullYear() === now.getFullYear() &&
      o.paidAt.getMonth() === now.getMonth(),
  );
  // Products with their own stock that have run out (sets and pieces show on their product's page)
  const soldOut = products.filter((p) => p.stock === 0);

  return (
    <>
      <h1>Overview</h1>
      <ul className="admin-stats">
        <li>
          <strong>{toPost.length}</strong>
          <span>{toPost.length === 1 ? "order" : "orders"} to post</span>
        </li>
        <li>
          <strong>{formatPrice(thisMonth.reduce((sum, o) => sum + o.totalPence, 0))}</strong>
          <span>
            sales this month, {thisMonth.length} {thisMonth.length === 1 ? "order" : "orders"}
          </span>
        </li>
        <li>
          <strong>{customers.length}</strong>
          <span>{customers.length === 1 ? "customer" : "customers"}</span>
        </li>
        <li>
          <strong>{waitlist.length}</strong>
          <span>waitlist signups, {waitlist.filter((s) => s.promoEmails).length} want news and offers</span>
        </li>
      </ul>

      <h2>To post</h2>
      <OrdersTable orders={toPost} />

      {soldOut.length > 0 && (
        <>
          <h2>Sold out</h2>
          <p>
            {soldOut.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && ", "}
                <Link href={adminHref(`/products/${p.slug}`)}>{p.name}</Link>
              </span>
            ))}
          </p>
        </>
      )}
    </>
  );
}
