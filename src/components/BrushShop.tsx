"use client";

import { useState } from "react";
import type { Product } from "@/lib/products";
import AddToCartButton from "./AddToCartButton";
import BrushPhotos, { type Photo } from "./BrushPhotos";
import ProductPrice from "./ProductPrice";

const PHOTOS: Photo[] = [
  // The single brushes first, then the bundles
  {
    src: "/products/brushes/brushes-close-up.jpg",
    alt: "Close-up of the small, medium and large brush tips",
    hint: { hover: "Hover over a brush to see its size", touch: "Tap a brush to see its size" },
    // Measured on the photo: the tip of each brush, and its slope to the right edge
    spots: [
      { label: "Large", note: "approx. 2 cm", x: 51, y: 41.5, length: 56, angle: 28.6 },
      { label: "Medium", note: "approx. 1.7 cm", x: 43.5, y: 50.5, length: 63, angle: 27.2 },
      { label: "Small", note: "approx. 1.5 cm", x: 36.5, y: 57, length: 72, angle: 28.1 },
    ],
  },
  {
    src: "/products/brushes/brushes-general.jpg",
    alt: "Petrykivka brushes on linen pouches: a set of three, a set of two and a single brush",
    hint: { hover: "Hover over the brushes to see the bundles", touch: "Tap the brushes to see the bundles" },
    // Measured on the photo: each group's tips, and its slope to the right edge
    spots: [
      { label: "Bundle of 3", x: 60, y: 16, length: 41, angle: 16.5, thickness: 20 },
      { label: "Bundle of 2", x: 35.5, y: 35, length: 68, angle: 18.7, thickness: 14 },
      { label: "Single", x: 2.5, y: 62.5, length: 104, angle: 20.6, labelAbove: true },
    ],
  },
  // Landscape, so shown whole rather than cropped to the portrait frame
  { src: "/products/brushes/practice-sheet.png", alt: "Petrykivka practice sheet with brush strokes to trace", whole: true, ratio: 6250 / 4419 },
];

const SINGLE = "single";

// The Brushes page as one product: the photos on the left, and on the right a
// choice of a single brush (then its size) or a set (then the size of each
// brush in it, see AddToCartButton). Each choice is one of the brush products,
// so the cart and stock work as they do for any product.
export default function BrushShop({ name, description, products }: { name: string; description: string; products: Product[] }) {
  const singles = products.filter((p) => !p.options);
  const sets = products.filter((p) => p.options);
  // A set names each size ("Small" -> "small-brush"), which labels the single brushes
  const sizeNames = Object.fromEntries(Object.entries(sets[0]?.options?.values ?? {}).map(([size, slug]) => [slug, size]));

  const [bundle, setBundle] = useState(singles.length > 0 ? SINGLE : sets[0]?.slug);
  const [size, setSize] = useState((singles.find((p) => p.stock) ?? singles[0])?.slug);
  const selected =
    bundle === SINGLE ? singles.find((p) => p.slug === size) : sets.find((p) => p.slug === bundle);

  return (
    <div className="product brush-shop">
      <div className="product__photos">
        <BrushPhotos photos={PHOTOS} sizes="(max-width: 700px) 100vw, 420px" />
      </div>
      <div className="product__details">
        <h1>{name}</h1>
        {selected && <ProductPrice product={selected} className="product__price" />}
        <p>{description}</p>
        <p className="brush-shop__includes">Brushes come with a storage pouch and a practice sheet.</p>

        <Choices
          label="Bundle"
          value={bundle}
          onChange={setBundle}
          options={[
            ...(singles.length > 0 ? [{ value: SINGLE, label: "Single brush" }] : []),
            ...sets.map((p) => ({ value: p.slug, label: p.name })),
          ]}
        />
        {bundle === SINGLE && (
          <Choices
            label="Size"
            value={size}
            onChange={setSize}
            options={singles.map((p) => ({ value: p.slug, label: sizeNames[p.slug] ?? p.name, soldOut: !p.stock }))}
          />
        )}

        {/* Keyed so a set's picks start afresh when another bundle is chosen */}
        {selected && <AddToCartButton key={selected.slug} product={selected} />}
      </div>
    </div>
  );
}

type ChoicesProps = {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; soldOut?: boolean }[];
};

// A row of outlined buttons, one picked at a time (radio buttons underneath, so
// the arrow keys move between them)
function Choices({ label, value, onChange, options }: ChoicesProps) {
  return (
    <fieldset className="choices">
      <legend>{label}</legend>
      <div className="choices__options">
        {options.map((option) => (
          <label key={option.value} className={option.soldOut ? "choices__option choices__option--sold-out" : "choices__option"}>
            <input
              type="radio"
              name={label}
              value={option.value}
              checked={option.value === value}
              disabled={option.soldOut}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
