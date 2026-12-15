import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { formatTechnique } from "@/lib/products";
import { fixture } from "@/test/fixtures";
import ProductDetails from "./ProductDetails";

const size = <p>Approx. size: 8 cm</p>;
const lines = () => screen.getAllByText(/:/).map((p) => p.textContent);

describe("ProductDetails", () => {
  test("a ceramic piece without its own details shows the usual ones, then the size", () => {
    render(<ProductDetails product={fixture("vase")} size={size} />);
    expect(screen.getByRole("heading", { name: "Details" })).toBeInTheDocument();
    expect(lines()).toEqual(["Material: Stoneware", "Technique: Hand-built & hand-painted", "Finish: Clear glossy glaze", "Approx. size: 8 cm"]);
  });

  test("its own details, leaving out what isn't set", () => {
    const product = { ...fixture("vase"), details: { material: "Porcelain", technique: ["Wheel-thrown"] } };
    render(<ProductDetails product={product} size={size} />);
    expect(lines()).toEqual(["Material: Porcelain", "Technique: Wheel-thrown", "Approx. size: 8 cm"]);
  });

  test("the brushes, or a product with none chosen, show only the size", () => {
    render(<ProductDetails product={fixture("small-brush")} size={size} />);
    render(<ProductDetails product={{ ...fixture("vase"), details: {} }} size={size} />);
    expect(screen.queryByRole("heading", { name: "Details" })).not.toBeInTheDocument();
    expect(lines()).toEqual(["Approx. size: 8 cm", "Approx. size: 8 cm"]);
  });

  test("techniques read as a list", () => {
    expect(formatTechnique(["Hand-built", "Hand-sculpted", "Hand-painted"])).toBe("Hand-built, hand-sculpted & hand-painted");
    expect(formatTechnique([])).toBe("");
  });
});
