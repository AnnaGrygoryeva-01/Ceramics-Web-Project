"use client";

import { useEffect, useRef, useState } from "react";
import { centred, clampOffset, cropArea, drawnSize, frameSize, zoomAround, type Point, type Size } from "./crop";

type Props = {
  src: string; // The photo: a file just chosen (object URL) or one already uploaded
  aspect: number; // Width / height of the frame it's shown in: 1 for products
  onDone: (photo: Blob) => void;
  onCancel: () => void;
};

const MAX_ZOOM = 4;

// Shows the photo in a frame shaped like the shop's, to drag into place and zoom.
// "Use this crop" cuts out exactly what's in the frame, so the photo fills the
// shop's frame with no gaps. Arrow keys move it, + and − zoom.
export default function PhotoCropper({ src, aspect, onDone, onCancel }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [photo, setPhoto] = useState<Size>();
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const drag = useRef<{ pointer: Point; offset: Point }>(undefined);
  // The frame on screen: 420 px wide, or narrower to fit a phone
  const [frameWidth] = useState(() => Math.min(420, window.innerWidth - 72));
  const frame = frameSize(frameWidth, aspect);

  useEffect(() => {
    dialogRef.current?.showModal();
    const image = new Image();
    image.onload = () => {
      imageRef.current = image;
      const size = { width: image.naturalWidth, height: image.naturalHeight };
      setPhoto(size);
      setOffset(centred(drawnSize(size, frame, 1), frame));
    };
    image.onerror = () => setFailed(true);
    image.src = src;
    // Only when the photo changes; the frame follows the aspect, which doesn't
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  const drawn = photo ? drawnSize(photo, frame, zoom) : { width: 0, height: 0 };

  function moveTo(next: Point) {
    if (photo) setOffset(clampOffset(next, drawn, frame));
  }

  function zoomTo(next: number) {
    if (!photo) return;
    const value = Math.min(MAX_ZOOM, Math.max(1, next));
    const after = drawnSize(photo, frame, value);
    setZoom(value);
    setOffset(clampOffset(zoomAround(offset, frame, drawn, after), after, frame));
  }

  async function finish() {
    const image = imageRef.current;
    if (!image || !photo) return;
    const { source, output } = cropArea(photo, frame, drawn, offset);
    const canvas = document.createElement("canvas");
    canvas.width = output.width;
    canvas.height = output.height;
    canvas.getContext("2d")!.drawImage(image, source.x, source.y, source.width, source.height, 0, 0, output.width, output.height);
    canvas.toBlob((blob) => blob && onDone(blob), "image/jpeg", 0.9);
  }

  return (
    <dialog ref={dialogRef} className="admin-cropper" aria-label="Adjust the photo" onCancel={onCancel}>
      <h2>Adjust the photo</h2>
      {failed ? (
        <p className="contact-form__error" role="alert">
          This photo couldn&rsquo;t be opened. Please choose a JPEG or PNG.
        </p>
      ) : (
        <>
          <p className="admin-muted">Drag to move it, and zoom to choose what fills the frame, just as the shop shows it.</p>
          <div
            className="admin-cropper__frame"
            style={{ width: frame.width, height: frame.height }}
            tabIndex={0}
            role="application"
            aria-label="Photo to crop. Arrow keys move it, plus and minus zoom."
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { pointer: { x: event.clientX, y: event.clientY }, offset };
            }}
            onPointerMove={(event) => {
              if (!drag.current) return;
              moveTo({
                x: drag.current.offset.x + event.clientX - drag.current.pointer.x,
                y: drag.current.offset.y + event.clientY - drag.current.pointer.y,
              });
            }}
            onPointerUp={() => (drag.current = undefined)}
            onPointerCancel={() => (drag.current = undefined)}
            onWheel={(event) => zoomTo(zoom - event.deltaY / 500)}
            onKeyDown={(event) => {
              const step = event.shiftKey ? 40 : 10;
              const moves: Record<string, Point> = {
                ArrowLeft: { x: step, y: 0 },
                ArrowRight: { x: -step, y: 0 },
                ArrowUp: { x: 0, y: step },
                ArrowDown: { x: 0, y: -step },
              };
              if (moves[event.key]) {
                event.preventDefault();
                moveTo({ x: offset.x + moves[event.key].x, y: offset.y + moves[event.key].y });
              } else if (event.key === "+" || event.key === "=") zoomTo(zoom + 0.1);
              else if (event.key === "-") zoomTo(zoom - 0.1);
            }}
          >
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element -- moved and scaled by hand while cropping
              <img
                src={src}
                alt=""
                draggable={false}
                style={{ width: drawn.width, height: drawn.height, transform: `translate(${offset.x}px, ${offset.y}px)` }}
              />
            )}
          </div>
          <label className="admin-cropper__zoom">
            Zoom
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(event) => zoomTo(Number(event.target.value))}
            />
          </label>
        </>
      )}
      <div className="admin-actions">
        {!failed && (
          <button type="button" className="button" disabled={!photo} onClick={finish}>
            Use this crop
          </button>
        )}
        <button type="button" className="admin-link-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}
