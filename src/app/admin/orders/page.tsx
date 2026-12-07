import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getShopRecords } from "@/server/composition";
import { ORDER_STATUSES, type OrderStatus } from "@/server/domain/order";
import { STATUS_LABELS } from "../format";
import OrdersTable from "../OrdersTable";
import { adminHref, requireAdmin } from "../session";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  await requireAdmin();
  const { status } = await searchParams;
  const filter = ORDER_STATUSES.find((s) => s === status) as OrderStatus | undefined;
  const orders = await getShopRecords().listOrders(filter ? { status: filter } : undefined);

  return (
    <>
      <h1>Orders</h1>
      <nav className="admin-filters" aria-label="Show orders">
        <Link href={adminHref("/orders")} aria-current={!filter || undefined}>
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={adminHref(`/orders?status=${s}`)} aria-current={s === filter || undefined}>
            {STATUS_LABELS[s]}
          </Link>
        ))}
      </nav>
      <OrdersTable orders={orders} />
      <p className="admin-muted">
        &ldquo;Checkout not finished&rdquo; orders are customers who opened the payment form but haven&rsquo;t paid. They
        hold their pieces for 35 minutes, then let them go.
      </p>
    </>
  );
}
