import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCatalogueStore, getOrderStore } from "@/server/composition";
import type { ProductFileEntry } from "@/server/domain/catalogue";
import { formatPrice } from "../format";
import { adminHref, requireAdmin } from "../session";
import { moveAction } from "./actions";
import { toLeft } from "./stock";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}

// Move up / Move down buttons, each a tiny form so they work without JavaScript too
function MoveButtons({ fields, name, first, last }: { fields: Record<string, string>; name: string; first: boolean; last: boolean }) {
  return (
    <span className="admin-move">
      {(["up", "down"] as const).map((direction) => (
        <form key={direction} action={moveAction}>
          {Object.entries(fields).map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))}
          <input type="hidden" name="direction" value={direction} />
          <button
            type="submit"
            className="admin-move__button"
            disabled={direction === "up" ? first : last}
            aria-label={`Move ${name} ${direction}`}
            title={`Move ${direction}`}
          >
            {direction === "up" ? "↑" : "↓"}
          </button>
        </form>
      ))}
    </span>
  );
}

// "£9.00", or "£20.00–£24.00" when pieces have their own prices
function priceText(entry: ProductFileEntry) {
  const prices = [...new Set((entry.variants ?? []).map((v) => v.price ?? entry.price))].filter((p) => p !== undefined);
  if (prices.length > 1) return `${formatPrice(Math.min(...prices))}–${formatPrice(Math.max(...prices))}`;
  const price = prices[0] ?? entry.price;
  return price === undefined ? "" : formatPrice(price);
}

function stockText(entry: ProductFileEntry) {
  if (entry.options) return `Set of ${entry.options.count}`;
  if (entry.variants?.length) {
    const left = entry.variants.filter((v) => v.stock > 0).length;
    return `${left} of ${entry.variants.length} ${entry.variants.length === 1 ? "piece" : "pieces"} left`;
  }
  return entry.stock === 0 ? "Sold out" : `${entry.stock} left`;
}

async function Products({ searchParams }: Pick<PageProps<"/admin/products">, "searchParams">) {
  await requireAdmin();
  const { deleted } = await searchParams;
  const [files, held] = await Promise.all([getCatalogueStore().load(), getOrderStore().heldStock()]);

  return (
    <>
      <h1>Products</h1>
      {deleted && (
        <p className="admin-message" role="status">
          Deleted. It&rsquo;s gone from the shop; past orders keep their details.
        </p>
      )}
      <div className="admin-toolbar">
        <Link className="button" href={adminHref("/products/new")}>
          Add a product
        </Link>
        <Link href={adminHref("/collections/new")}>Add a collection</Link>
      </div>

      <p className="admin-muted">
        Use the arrows to change the order: products are shown in this order on their collection&rsquo;s page (the
        &ldquo;Featured&rdquo; sort), and collections in this order on the Shop page.
      </p>

      {files.collections.map((collection, ci) => {
        const entries = (files.products[collection.slug] ?? []).map((e) => toLeft(e, held));
        return (
          <section key={collection.slug}>
            <h2 className="admin-heading-row">
              <span>
                {collection.name}
                {collection.comingSoon && <span className="admin-muted"> · coming soon</span>}
              </span>
              <MoveButtons
                fields={{ kind: "collection", slug: collection.slug }}
                name={collection.name}
                first={ci === 0}
                last={ci === files.collections.length - 1}
              />
            </h2>
            <p className="admin-toolbar">
              <Link href={adminHref(`/collections/${collection.slug}`)}>Edit collection</Link>
              <Link href={adminHref(`/products/new?collection=${collection.slug}`)}>Add a product here</Link>
              <Link href={`/shop/${collection.slug}`} target="_blank" rel="noopener">
                View in shop ↗
              </Link>
            </p>
            {entries.length === 0 ? (
              <p className="admin-muted">No products yet.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>
                        <span className="visually-hidden">Order</span>
                      </th>
                      <th>Product</th>
                      <th>Stock</th>
                      <th className="number">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry, i) => (
                      <tr key={entry.slug}>
                        <td className="admin-move-cell">
                          <MoveButtons
                            fields={{ kind: "product", slug: entry.slug, collection: collection.slug }}
                            name={entry.name}
                            first={i === 0}
                            last={i === entries.length - 1}
                          />
                        </td>
                        <td>
                          <Link href={adminHref(`/products/${entry.slug}`)}>{entry.name}</Link>
                        </td>
                        <td>{stockText(entry)}</td>
                        <td className="number">{priceText(entry)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
