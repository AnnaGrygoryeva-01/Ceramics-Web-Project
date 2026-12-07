import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminHref, requireAdmin } from "../../session";
import CollectionForm from "../../products/CollectionForm";

export const metadata: Metadata = { title: "New collection" };

export default function NewCollectionPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <NewCollection />
    </Suspense>
  );
}

async function NewCollection() {
  await requireAdmin();
  return (
    <>
      <p>
        <Link href={adminHref("/products")}>&larr; All products</Link>
      </p>
      <h1>New collection</h1>
      <CollectionForm initial={{ slug: "", name: "", description: "", comingSoon: true }} isNew uploadUrl={adminHref("/upload")} />
    </>
  );
}
