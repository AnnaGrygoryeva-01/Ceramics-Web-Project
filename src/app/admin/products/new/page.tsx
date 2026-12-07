import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminHref, requireAdmin } from "../../session";
import { emptyDraft } from "../draft";
import { productFormData } from "../form-data";
import ProductForm from "../ProductForm";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <NewProduct searchParams={searchParams} />
    </Suspense>
  );
}

async function NewProduct({ searchParams }: Pick<PageProps<"/admin/products/new">, "searchParams">) {
  await requireAdmin();
  const { collection } = await searchParams;
  const { collections, setChoices, uploadUrl } = await productFormData();
  const start = collections.find((c) => c.slug === collection)?.slug ?? collections[0]?.slug ?? "";
  return (
    <>
      <p>
        <Link href={adminHref("/products")}>&larr; All products</Link>
      </p>
      <h1>New product</h1>
      <ProductForm initial={emptyDraft(start)} collections={collections} setChoices={setChoices} uploadUrl={uploadUrl} />
    </>
  );
}
