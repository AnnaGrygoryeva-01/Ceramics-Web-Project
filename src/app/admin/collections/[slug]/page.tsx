import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCatalogueStore } from "@/server/composition";
import { adminHref, requireAdmin } from "../../session";
import CollectionForm from "../../products/CollectionForm";

export const metadata: Metadata = { title: "Edit collection" };

export default function EditCollectionPage({ params, searchParams }: PageProps<"/admin/collections/[slug]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <EditCollection params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditCollection({ params, searchParams }: Omit<PageProps<"/admin/collections/[slug]">, "children">) {
  await requireAdmin();
  const [{ slug }, { saved }] = await Promise.all([params, searchParams]);
  const collection = (await getCatalogueStore().load()).collections.find((c) => c.slug === slug);
  if (!collection) notFound();
  return (
    <>
      <p>
        <Link href={adminHref("/products")}>&larr; All products</Link>
      </p>
      <h1>{collection.name}</h1>
      <CollectionForm key={JSON.stringify(collection)} initial={collection} isNew={false} uploadUrl={adminHref("/upload")} saved={saved === "1"} />
    </>
  );
}
