"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { isSoldOut } from "@/lib/cart-stock";
import { useProductLookup } from "@/lib/catalogue-store";
import type { Product } from "@/lib/products";
import { getPieces, usePiece } from "./PieceChoice";
import PhotoOrPlaceholder from "./PhotoOrPlaceholder";
import ProductImage from "./ProductImage";

type Props = {
  product: Product;
  sizes: string;
  priority?: boolean;
  href?: string; // Makes the photos a link, e.g. to the product page from a card
  enlarge?: boolean; // Clicking a photo shows it large, over the blurred page
  morePhotos?: boolean; // Adds the product's extra photos (its own page; cards keep one photo)
};

// One photo in the carousel: a piece the customer can pick, or an extra photo
type Slide = { key: string; src?: string; alt: string; label: string; piece?: string; sold?: boolean };

// The product's photo, or a carousel: every piece of a product with pieces, in
// step with the piece picker, then (on its page) the product's extra photos.
// Arrows, dots, or swiping move between them; landing on a piece picks it.
export default function ProductPhotos({ product, sizes, priority, href, enlarge, morePhotos }: Props) {
  const getProduct = useProductLookup();
  const [picked, setPicked] = usePiece(product.options);
  const pieces = getPieces(product, getProduct);
  const extras = morePhotos ? (product.photos ?? []) : [];

  const slides: Slide[] = [
    ...(pieces.length > 0
      ? pieces.map(({ name, piece }) => ({
          key: name,
          src: piece.image,
          alt: piece.alt ?? piece.name,
          label: name,
          piece: name,
          sold: !piece.stock,
        }))
      : [{ key: "main", src: product.image, alt: product.alt ?? product.name, label: "Photo 1" }]),
    // Numbered after the main photo, or on their own after pieces ("No. 1", "No. 2", "Extra photo 1")
    ...extras.map((photo, i) => ({
      key: `extra-${i}`,
      src: photo.image,
      alt: photo.alt,
      label: pieces.length > 0 ? `Extra photo ${i + 1}` : `Photo ${i + 2}`,
    })),
  ];
  const piecesOnly = extras.length === 0;

  // The slide showing: the picked piece's, unless an extra photo was moved to
  // while that piece was picked (picking another piece goes back to its photo)
  const [onExtra, setOnExtra] = useState<{ index: number; picked?: string }>();
  const pieceIndex = Math.max(0, slides.findIndex((s) => s.piece !== undefined && s.piece === picked));
  const index = onExtra && onExtra.picked === picked ? onExtra.index : pieceIndex;

  function go(i: number) {
    const slide = slides[i];
    if (!slide) return;
    if (slide.piece !== undefined) {
      setPicked(slide.piece);
      setOnExtra(undefined);
    } else {
      setOnExtra({ index: i, picked });
    }
  }

  const trackRef = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);

  // Show the current photo: straight away the first time, smoothly after that
  // (unless the visitor prefers less motion)
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const left = index * track.clientWidth;
    if (Math.abs(track.scrollLeft - left) > 1) {
      const smooth = scrolled.current && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollTo({ left, behavior: smooth ? "smooth" : "instant" });
    }
    scrolled.current = true;
  }, [index, slides.length]);

  // Swiping goes to the photo it stops on (picking it, if it's a piece). Waits
  // for the scroll to settle, so a smooth scroll passing other photos doesn't
  // pick them on the way.
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  function onScroll() {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const track = trackRef.current;
      if (!track || track.clientWidth === 0) return;
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== index) go(i);
    }, 120);
  }

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [enlarged, setEnlarged] = useState<{ src: string; alt: string }>();
  function show(src: string | undefined, alt: string) {
    if (!src) return;
    setEnlarged({ src, alt });
    dialogRef.current?.showModal();
  }

  const linked = (photo: ReactNode, src: string | undefined, alt: string) =>
    href ? (
      // The product name next to the photos is the link for keyboards and screen readers
      <Link href={href} prefetch tabIndex={-1} aria-hidden="true">
        {photo}
      </Link>
    ) : enlarge && src ? (
      <button type="button" className="photo-enlarge" aria-label={`Enlarge: ${alt}`} onClick={() => show(src, alt)}>
        {photo}
      </button>
    ) : (
      photo
    );

  // Esc or a click beside the photo closes it (built into <dialog>), and focus
  // goes back to the photo
  const lightbox = enlarge && (
    <dialog
      ref={dialogRef}
      className="lightbox lightbox--blur"
      aria-label={enlarged?.alt ?? "Enlarged photo"}
      onClose={() => setEnlarged(undefined)}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
    >
      {enlarged && (
        <div className="lightbox__frame lightbox__frame--photo">
          <Image src={enlarged.src} alt={enlarged.alt} width={0} height={0} sizes="90vw" />
        </div>
      )}
      <button type="button" className="lightbox__close" aria-label="Close" onClick={() => dialogRef.current?.close()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </dialog>
  );

  if (slides.length < 2) {
    // Labelled "Sold" like a sold piece in a carousel, so every sold-out photo
    // says so. A set is sold out when its picks are.
    const sold = getProduct ? isSoldOut(getProduct, product) : !product.options && !product.stock;
    return (
      <>
        {linked(
          <ProductImage product={product} sizes={sizes} priority={priority} sold={sold} />,
          product.image,
          product.alt ?? product.name,
        )}
        {lightbox}
      </>
    );
  }

  const what = piecesOnly ? "piece" : "photo";

  return (
    <div className="carousel" role="group" aria-roledescription="carousel" aria-label={`Photos of ${product.name}`}>
      <div className="carousel__track" ref={trackRef} onScroll={onScroll}>
        {slides.map((slide, i) => (
          <div
            key={slide.key}
            className="carousel__slide product-image"
            role="group"
            aria-roledescription="slide"
            aria-label={`${slide.label}, ${i + 1} of ${slides.length}`}
          >
            {linked(
              <PhotoOrPlaceholder src={slide.src} alt={slide.alt} sizes={sizes} priority={priority && i === 0} />,
              slide.src,
              slide.alt,
            )}
            {slide.sold && <span className="carousel__sold">Sold</span>}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="carousel__arrow carousel__arrow--prev"
        aria-label={`Previous ${what}`}
        disabled={index === 0}
        onClick={() => go(index - 1)}
      >
        <Chevron />
      </button>
      <button
        type="button"
        className="carousel__arrow carousel__arrow--next"
        aria-label={`Next ${what}`}
        disabled={index === slides.length - 1}
        onClick={() => go(index + 1)}
      >
        <Chevron />
      </button>
      <div className="carousel__dots">
        {slides.map((slide, i) => (
          <button
            key={slide.key}
            type="button"
            aria-label={`Show ${slide.label}`}
            aria-current={i === index || undefined}
            onClick={() => go(i)}
          />
        ))}
      </div>
      {lightbox}
    </div>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
