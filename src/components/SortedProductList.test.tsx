import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { fixture, fixtureCollections } from "@/test/fixtures";
import SortedProductList from "./SortedProductList";

vi.mock("@/lib/catalogue-store", async () => (await import("@/test/fixtures")).mockCatalogueStore());

const list = ["vase", "small-brush", "bowl", "large-brush"].map(fixture);
const names = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);

async function pick(user: ReturnType<typeof userEvent.setup>, label: string, value: string) {
  const dropdown = screen.getByText(label).parentElement!;
  await user.click(within(dropdown).getByRole("combobox"));
  await user.click(within(dropdown).getByRole("option", { name: value }));
}

describe("SortedProductList", () => {
  test("shows products in the given order by default", () => {
    render(<SortedProductList products={list} />);
    expect(names()).toEqual(["Vase", "Small Brush", "Bowl", "Large Brush"]);
    expect(screen.queryByText("Collection")).not.toBeInTheDocument();
  });

  test("sorts by price", async () => {
    const user = userEvent.setup();
    render(<SortedProductList products={list} />);

    await pick(user, "Sort by", "Price: low to high");
    expect(names()).toEqual(["Bowl", "Small Brush", "Large Brush", "Vase"]);

    await pick(user, "Sort by", "Price: high to low");
    expect(names()).toEqual(["Vase", "Large Brush", "Small Brush", "Bowl"]);

    await pick(user, "Sort by", "Featured");
    expect(names()).toEqual(["Vase", "Small Brush", "Bowl", "Large Brush"]);
  });

  test("puts sold out products last by default, keeping the featured order otherwise", () => {
    render(<SortedProductList products={["mug", "vase", "small-brush", "bowl"].map(fixture)} />);
    expect(names()).toEqual(["Vase", "Small Brush", "Bowl", "Mug"]);
  });

  test("keeps sold out products last when sorting by price", async () => {
    const user = userEvent.setup();
    render(<SortedProductList products={["mug", "vase", "small-brush", "bowl"].map(fixture)} />);

    await pick(user, "Sort by", "Price: low to high");
    expect(names().at(-1)).toBe("Mug");

    await pick(user, "Sort by", "Price: high to low");
    expect(names().at(-1)).toBe("Mug");
  });

  test("no longer offers a separate availability sort", async () => {
    const user = userEvent.setup();
    render(<SortedProductList products={list} />);
    await user.click(within(screen.getByText("Sort by").parentElement!).getByRole("combobox"));
    expect(screen.queryByRole("option", { name: "Availability" })).not.toBeInTheDocument();
  });

  test("shows a collection as one card linking to its page, priced from its cheapest product", () => {
    const brushes = fixtureCollections.find((c) => c.slug === "brushes")!;
    const teaser = { teaser: brushes, products: ["small-brush", "large-brush"].map(fixture) };
    render(<SortedProductList products={[fixture("mug"), teaser, fixture("vase")]} />);

    // The sold out mug goes after it
    expect(names()).toEqual([brushes.name, "Vase", "Mug"]);
    expect(screen.getByRole("link", { name: brushes.name })).toHaveAttribute("href", "/shop/brushes");
    expect(screen.getByText(/^From £/)).toBeInTheDocument();
  });

  test("filters by collection when collections are given", async () => {
    const user = userEvent.setup();
    render(<SortedProductList products={list} collections={fixtureCollections} />);

    await pick(user, "Collection", "Brushes");
    expect(names()).toEqual(["Small Brush", "Large Brush"]);

    // Filter and sort together
    await pick(user, "Sort by", "Price: high to low");
    expect(names()).toEqual(["Large Brush", "Small Brush"]);

    await pick(user, "Collection", "All collections");
    expect(names()).toHaveLength(4);
  });

  test("each card links to its product and shows the price, with no cart button", () => {
    render(<SortedProductList products={[fixture("vase")]} />);
    expect(screen.getByRole("link", { name: "Vase" })).toHaveAttribute("href", "/shop/floral/vase");
    expect(screen.getByText("£48.00")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /add to cart|sold out/i })).not.toBeInTheDocument();
  });

  test("a sold out product says so on its card", () => {
    render(<SortedProductList products={["vase", "mug"].map(fixture)} />);
    expect(screen.getAllByText("Sold out")).toHaveLength(1);
  });
});
