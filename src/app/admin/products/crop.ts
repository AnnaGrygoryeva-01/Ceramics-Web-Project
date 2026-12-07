// The maths for cropping a photo to the shape of the frame it's shown in. The
// photo is drawn in a frame `frame` wide and `frame / aspect` high, scaled to
// at least cover it (zoom 1), and moved by `offset` (its top-left corner, in
// frame pixels, so always 0 or less).

export type Size = { width: number; height: number };
export type Point = { x: number; y: number };

export const frameSize = (frame: number, aspect: number): Size => ({ width: frame, height: Math.round(frame / aspect) });

// How big the photo is drawn: just covering the frame at zoom 1, bigger after
export function drawnSize(photo: Size, frame: Size, zoom: number): Size {
  const cover = Math.max(frame.width / photo.width, frame.height / photo.height);
  return { width: photo.width * cover * zoom, height: photo.height * cover * zoom };
}

// Keeps the photo covering the whole frame, never showing a gap at an edge
export function clampOffset(offset: Point, drawn: Size, frame: Size): Point {
  return {
    x: Math.min(0, Math.max(frame.width - drawn.width, offset.x)),
    y: Math.min(0, Math.max(frame.height - drawn.height, offset.y)),
  };
}

// Centred in the frame
export const centred = (drawn: Size, frame: Size): Point => ({
  x: (frame.width - drawn.width) / 2,
  y: (frame.height - drawn.height) / 2,
});

// Zooming keeps the point at the middle of the frame where it was
export function zoomAround(offset: Point, frame: Size, before: Size, after: Size): Point {
  const ratio = after.width / before.width;
  const middle = { x: frame.width / 2, y: frame.height / 2 };
  return { x: middle.x - (middle.x - offset.x) * ratio, y: middle.y - (middle.y - offset.y) * ratio };
}

// The part of the original photo inside the frame, in the photo's own pixels,
// and the size to save it at: as sharp as the photo allows, at most `max` wide
export function cropArea(photo: Size, frame: Size, drawn: Size, offset: Point, max = 1600) {
  const scale = photo.width / drawn.width; // Photo pixels per frame pixel
  const source = { x: -offset.x * scale, y: -offset.y * scale, width: frame.width * scale, height: frame.height * scale };
  const width = Math.round(Math.min(max, source.width));
  return { source, output: { width, height: Math.round((width * frame.height) / frame.width) } };
}
