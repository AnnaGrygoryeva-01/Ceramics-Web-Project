import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getOrderStore } from "@/server/composition";
import { adminHref, requireAdmin } from "../../session";
import DeleteProduct from "../DeleteProduct";
import { entryToDraft } from "../draft";
import { productFormData } from "../form-data";
import ProductForm from "../ProductForm";
import { toLeft } from "../stock";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[slug]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <EditProduct params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProduct({ params, searchParams }: Omit<PageProps<"/admin/products/[slug]">, "children">) {
  await requireAdmin();
  const [{ slug }, { saved }] = await Promise.all([params, searchParams]);
  const [{ files, collections, setChoices, uploadUrl }, held] = await Promise.all([
    productFormData(),
    getOrderStore().heldStock(),
  ]);
  const found = Object.entries(files.products)
    .flatMap(([collection, entries]) => entries.map((entry) => ({ collection, entry })))
    .find(({ entry }) => entry.slug === slug);
  if (!found) notFound();

  return (
    <>
      <p>
        <Link href={adminHref("/products")}>&larr; All products</Link>
      </p>
      <h1>{found.entry.name}</h1>
      <p className="admin-toolbar">
        <Link href={`/shop/${found.collection}/${slug}`} target="_blank" rel="noopener">
          View in shop ↗
        </Link>
      </p>
      <p className="admin-form__hint">Stock is what&rsquo;s left to sell now: sold pieces are already taken off.</p>
      <ProductForm
        // A fresh form after saving, showing what was saved
        key={JSON.stringify(found.entry)}
        initial={entryToDraft(found.collection, toLeft(found.entry, held))}
        collections={collections}
        setChoices={setChoices}
        uploadUrl={uploadUrl}
        saved={saved === "new" || saved === "1" ? saved : undefined}
      />
      <h2>Delete</h2>
      <DeleteProduct slug={slug} name={found.entry.name} />
    </>
  );
}
