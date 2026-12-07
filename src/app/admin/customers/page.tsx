import type { Metadata } from "next";
import { Suspense } from "react";
import { getCatalogue } from "@/server/catalogue";
import { getShopRecords } from "@/server/composition";
import { formatDate, formatPrice } from "../format";
import { requireAdmin } from "../session";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Customers />
    </Suspense>
  );
}

async function Customers() {
  await requireAdmin();
  const records = getShopRecords();
  const [customers, waitlist, collections] = await Promise.all([
    records.listCustomers(),
    records.listWaitlist(),
    (await getCatalogue()).listCollections(),
  ]);
  const collectionName = (slug: string) => collections.find((c) => c.slug === slug)?.name ?? slug;
  const promo = waitlist.filter((s) => s.promoEmails);

  return (
    <>
      <h1>Customers</h1>
      <p className="admin-muted">People who have paid for an order, most recent first.</p>
      {customers.length === 0 ? (
        <p className="admin-muted">No customers yet.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th className="number">Orders</th>
                <th className="number">Spent</th>
                <th>Last order</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.email}>
                  <td>{c.name}</td>
                  <td>
                    <a href={`mailto:${c.email}`}>{c.email}</a>
                  </td>
                  <td className="number">{c.orders}</td>
                  <td className="number">{formatPrice(c.spentPence)}</td>
                  <td>{formatDate(c.lastOrderAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Waitlist</h2>
      <p className="admin-muted">
        {waitlist.length} {waitlist.length === 1 ? "signup" : "signups"}. Only email news and offers to the {promo.length}{" "}
        who ticked the box for them; everyone else only asked to hear when new pieces are ready.
      </p>
      {waitlist.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Waiting for</th>
                <th>News and offers</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {waitlist.map((s) => (
                <tr key={`${s.email} ${s.collection}`}>
                  <td>
                    <a href={`mailto:${s.email}`}>{s.email}</a>
                  </td>
                  <td>{collectionName(s.collection)}</td>
                  <td>{s.promoEmails ? `Yes, since ${formatDate(s.promoConsentAt ?? s.createdAt)}` : "No"}</td>
                  <td>{formatDate(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
