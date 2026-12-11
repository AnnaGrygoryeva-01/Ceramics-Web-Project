"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

// whole: not cropped to the frame. ratio: width / height, for the enlarged
// view's frame (3 / 4, portrait, unless given)
// spots: brushes in the photo that name themselves on hover, with a hint saying
// what hovering (or tapping, on a touch screen) shows (see Spots)
export type Photo = {
  src: string;
  alt: string;
  whole?: boolean;
  ratio?: number;
  spots?: Spot[];
  hint?: { hover: string; touch: string };
};

// One brush in a photo, as a band from its tip along its length. x and y place
// the tip (% of the photo's width and height), length is % of the width, and
// angle is how far the brush slopes down to the right, in degrees. thickness
// (% of the width) is wider to cover a group of brushes. The label shows left
// of the tip, or above the brush when the tip is at the photo's left edge.
// note: a smaller line under the label, e.g. the brush's approximate size.
export type Spot = {
  label: string;
  note?: string;
  x: number;
  y: number;
  length: number;
  angle: number;
  thickness?: number;
  labelAbove?: boolean;
};

// Keeps a sideways-scrolling track showing photo `index`, and makes the photo a
// swipe stops on the current one. Jumps straight there the first time (and each
// time `shown` turns true), smoothly after that unless the visitor prefers less motion.
function useSnapTrack(
  ref: RefObject<HTMLDivElement | null>,
  index: number,
  setIndex: (i: number) => void,
  count: number,
  shown = true,
) {
  const scrolled = useRef(false);

  useEffect(() => {
    const track = ref.current;
    if (!shown || !track) {
      scrolled.current = false;
      return;
    }
    const left = index * track.clientWidth;
    if (Math.abs(track.scrollLeft - left) > 1) {
      const smooth = scrolled.current && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollTo({ left, behavior: smooth ? "smooth" : "instant" });
    }
    scrolled.current = true;
  }, [ref, index, shown]);

  // Waits for the scroll to settle, so a smooth scroll doesn't pick photos on the way
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  function onScroll() {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const track = ref.current;
      if (!track || track.clientWidth === 0) return;
      setIndex(Math.min(count - 1, Math.round(track.scrollLeft / track.clientWidth)));
    }, 120);
  }

  return onScroll;
}

// Photos that scroll sideways one at a time: swipe, the arrows or the dots move
// between them. Clicking one shows it large over the blurred page, where it can
// be swiped (or moved with the arrows and arrow keys) the same way. Uses the
// same look as a product's carousel (see ProductPhotos).
export default function BrushPhotos({ photos, sizes }: { photos: Photo[]; sizes: string }) {
  const [index, setIndex] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  const smallRef = useRef<HTMLDivElement>(null);
  const largeRef = useRef<HTMLDivElement>(null);
  const onSmallScroll = useSnapTrack(smallRef, index, setIndex, photos.length);
  const onLargeScroll = useSnapTrack(largeRef, index, setIndex, photos.length, enlarged);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const several = photos.length > 1;

  function show(i: number) {
    setIndex(i);
    setEnlarged(true);
    dialogRef.current?.showModal();
  }

  const arrows = several && (
    <>
      <button
        type="button"
        className="carousel__arrow carousel__arrow--prev"
        aria-label="Previous photo"
        disabled={index === 0}
        onClick={() => setIndex(index - 1)}
      >
        <Chevron />
      </button>
      <button
        type="button"
        className="carousel__arrow carousel__arrow--next"
        aria-label="Next photo"
        disabled={index === photos.length - 1}
        onClick={() => setIndex(index + 1)}
      >
        <Chevron />
      </button>
    </>
  );

  return (
    // Shaped like the photo showing, e.g. landscape for the practice sheet
    <div
      className="carousel brush-photos"
      role="group"
      aria-roledescription="carousel"
      aria-label="Photos of the brushes"
      style={{ "--ratio": photos[index]?.ratio ?? 3 / 4 } as CSSProperties}
    >
      <div className="carousel__track" ref={smallRef} onScroll={onSmallScroll}>
        {photos.map((photo, i) => (
          <div
            key={photo.src}
            className={photo.whole ? "carousel__slide brush-photos__slide brush-photos__slide--whole" : "carousel__slide brush-photos__slide"}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${photos.length}`}
          >
            <button type="button" className="photo-enlarge" aria-label={`Enlarge: ${photo.alt}`} onClick={() => show(i)}>
              <Image src={photo.src} alt={photo.alt} fill sizes={sizes} priority={i === 0} />
            </button>
            {photo.spots && <Spots spots={photo.spots} hint={photo.hint} />}
          </div>
        ))}
      </div>
      {arrows}
      {several && (
        <div className="carousel__dots">
          {photos.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index || undefined}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}

      {/* Esc or a click beside the photo closes it (built into <dialog>) */}
      <dialog
        ref={dialogRef}
        className="lightbox lightbox--blur"
        aria-label={photos[index]?.alt ?? "Enlarged photo"}
        onClose={() => setEnlarged(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" && index > 0) setIndex(index - 1);
          if (event.key === "ArrowRight" && index < photos.length - 1) setIndex(index + 1);
        }}
      >
        {/* Shaped like the photo showing, e.g. landscape for the practice sheet */}
        <div className="lightbox__frame brush-lightbox" style={{ "--ratio": photos[index]?.ratio ?? 3 / 4 } as CSSProperties}>
          <div className="carousel__track" ref={largeRef} onScroll={onLargeScroll}>
            {photos.map((photo) => (
              <div key={photo.src} className={photo.whole ? "brush-lightbox__slide brush-photos__slide--whole" : "brush-lightbox__slide"}>
                {/* Loaded only once opened */}
                {enlarged && <Image src={photo.src} alt={photo.alt} fill sizes="90vw" />}
                {photo.spots && <Spots spots={photo.spots} hint={photo.hint} />}
              </div>
            ))}
          </div>
          {arrows}
        </div>
        <button type="button" className="lightbox__close" aria-label="Close" onClick={() => dialogRef.current?.close()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </dialog>
    </div>
  );
}

// Each brush's size shows next to its tip while the brush is hovered (or tapped
// on a touch screen), with a hint above saying so
function Spots({ spots, hint }: { spots: Spot[]; hint?: Photo["hint"] }) {
  return (
    <>
      {hint && (
        <p className="brush-spots__hint" aria-hidden="true">
          <span className="brush-spots__hint-hover">{hint.hover}</span>
          <span className="brush-spots__hint-touch">{hint.touch}</span>
        </p>
      )}
      {spots.map((spot) => (
        <span
          key={spot.label}
          className={spot.labelAbove ? "brush-spot brush-spot--label-above" : "brush-spot"}
          style={{ left: `${spot.x}%`, top: `${spot.y}%`, "--length": `${spot.length}cqw`, "--angle": `${spot.angle}deg`, "--thickness": `${spot.thickness ?? 7}cqw` } as CSSProperties}
        >
          {/* Focusable so a tap (or Tab) shows the size too */}
          <span className="brush-spot__band" tabIndex={0} aria-label={spot.note ? `${spot.label}, ${spot.note}` : spot.label} role="img" />
          <span className="brush-spot__label" aria-hidden="true">
            {spot.label}
            {spot.note && <span className="brush-spot__note">{spot.note}</span>}
          </span>
        </span>
      ))}
    </>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
