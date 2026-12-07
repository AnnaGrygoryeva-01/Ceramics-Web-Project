import { expect, test } from "vitest";
import { toLeft, toMade } from "./stock";

test("the admin edits what's left; the catalogue keeps how many were made", () => {
  const made = { slug: "bow", name: "Bow", description: "", variants: [
    { slug: "bow-01", label: "No. 1", stock: 1 },
    { slug: "bow-02", label: "No. 2", stock: 3 },
  ] };
  const held = { "bow-02": 2, brush: 5 };
  const left = toLeft(made, held);
  expect(left.variants!.map((v) => v.stock)).toEqual([1, 1]);
  expect(toMade(left, held)).toEqual(made);
  expect(toLeft({ slug: "brush", name: "B", description: "", stock: 8 }, held).stock).toBe(3);
  expect(toMade({ slug: "brush", name: "B", description: "", stock: 4 }, held).stock).toBe(9); // 4 more made
});
