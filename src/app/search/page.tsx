import type { Metadata } from "next";
import Form from "next/form";
import { Suspense, type CSSProperties } from "react";
import SortedProductList, { type CollectionTeaser } from "@/components/SortedProductList";
import { AS_ONE_CARD, type Product } from "@/lib/products";
import Link from "next/link";
import { searchPages, searchProducts } from "@/lib/search";
import { SITE_PAGES } from "./pages";
import { getCatalogue } from "@/server/catalogue";

export const metadata: Metadata = { title: "Search" };

// Search from the magnifying glass in the header: the words go in the address
// (/search?q=star), so a search can be shared or reloaded
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="search-page">
      <h1>Search</h1>
      <Suspense fallback={<SearchForm query="" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function SearchForm({ query }: { query: string }) {
  return (
    <Form action="/search" className="search-form" role="search">
      <div className="field">
        <label htmlFor="search-q">Search the shop</label>
        {/* Keyed so the box shows the new words after each search */}
        <input key={query} id="search-q" name="q" type="search" defaultValue={query} autoFocus={!query} />
      </div>
      <button type="submit" className="button">
        Search
      </button>
    </Form>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q) ?? "";
  const catalogue = await getCatalogue();
  const [all, products] = await Promise.all([catalogue.listCollections(), catalogue.listProducts()]);
  // Collections that aren't open yet are left out, with their products
  const collections = all.filter((c) => !c.comingSoon);
  const open = new Set(collections.map((c) => c.slug));
  const found = searchProducts(query, products.filter((p) => open.has(p.collection)), collections);

  // A collection with its own page (the brushes) is one card, as on Shop All
  const items: (Product | CollectionTeaser)[] = [];
  for (const product of found) {
    const collection = collections.find((c) => c.slug === product.collection);
    if (collection && AS_ONE_CARD.includes(collection.slug)) {
      if (!items.some((item) => "teaser" in item && item.teaser.slug === collection.slug)) {
        items.push({ teaser: collection, products: products.filter((p) => p.collection === collection.slug) });
      }
    } else {
      items.push(product);
    }
  }

  const pages = searchPages(query, SITE_PAGES);
  const total = items.length + pages.length;

  return (
    <>
      <SearchForm query={query} />
      {query.trim() && (
        <p className="search-page__count" role="status">
          {total === 0
            ? `Nothing found for “${query.trim()}”. Try another word, or browse the shop.`
            : `${total} ${total === 1 ? "result" : "results"} for “${query.trim()}”`}
        </p>
      )}
      {pages.length > 0 && (
        <ul className="search-pages">
          {pages.map((page) => (
            <li key={page.href}>
              <Link href={page.href}>{page.title}</Link>
              <p>{page.summary}</p>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        // Same layout as a collection page (--count: see .collection in globals.sass)
        <div className="collection collection--all" style={{ "--count": items.length } as CSSProperties}>
          <SortedProductList products={items} />
        </div>
      )}
    </>
  );
}
