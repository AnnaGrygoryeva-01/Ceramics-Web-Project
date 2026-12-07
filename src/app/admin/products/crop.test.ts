import { describe, expect, test } from "vitest";
import { centred, clampOffset, cropArea, drawnSize, frameSize, zoomAround } from "./crop";

const portrait = { width: 3000, height: 4000 }; // A phone photo
const square = frameSize(400, 1);

describe("cropping to the frame", () => {
  test("at zoom 1 a tall photo just covers a square frame, centred top to bottom", () => {
    const drawn = drawnSize(portrait, square, 1);
    expect(drawn.width).toBe(400);
    expect(drawn.height).toBeCloseTo(533.33, 1);
    expect(centred(drawn, square)).toEqual({ x: 0, y: (400 - drawn.height) / 2 });
  });

  test("the photo can't be moved so far that a gap shows", () => {
    const drawn = drawnSize(portrait, square, 1);
    expect(clampOffset({ x: 50, y: 80 }, drawn, square)).toEqual({ x: 0, y: 0 });
    expect(clampOffset({ x: -50, y: -900 }, drawn, square)).toEqual({ x: 0, y: 400 - drawn.height });
  });

  test("the crop is the square in the middle of the photo, saved at up to 1600 px", () => {
    const drawn = drawnSize(portrait, square, 1);
    const { source, output } = cropArea(portrait, square, drawn, centred(drawn, square));
    expect(source.x).toBeCloseTo(0);
    expect(source.y).toBeCloseTo(500); // (4000 - 3000) / 2
    expect(source.width).toBeCloseTo(3000);
    expect(source.height).toBeCloseTo(3000);
    expect(output).toEqual({ width: 1600, height: 1600 });
  });

  test("zooming in crops a smaller area, keeping the middle in place", () => {
    const before = drawnSize(portrait, square, 1);
    const after = drawnSize(portrait, square, 2);
    const offset = zoomAround(centred(before, square), square, before, after);
    const { source } = cropArea(portrait, square, after, offset);
    expect(source.width).toBeCloseTo(1500);
    expect(source.x + source.width / 2).toBeCloseTo(1500); // Still the middle
    expect(source.y + source.height / 2).toBeCloseTo(2000);
  });

  test("a small photo isn't blown up, and other frame shapes keep their shape", () => {
    const small = { width: 800, height: 600 };
    const card = frameSize(400, 4 / 5); // The Shop page's collection cards
    const drawn = drawnSize(small, card, 1);
    const { output } = cropArea(small, card, drawn, centred(drawn, card));
    expect(output.width).toBeLessThanOrEqual(800);
    expect(output.width / output.height).toBeCloseTo(4 / 5, 2);
  });
});
