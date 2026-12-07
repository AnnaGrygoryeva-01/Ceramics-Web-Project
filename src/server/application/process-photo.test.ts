import sharp from "sharp";
import { expect, test } from "vitest";
import { processPhoto } from "./process-photo";

test("shrinks a large photo to 1600 px, as JPEG, under a new random name", async () => {
  const big = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: "#7690a2" } }).png().toBuffer();
  const photo = await processPhoto(new Uint8Array(big));
  expect(photo).not.toBeNull();
  expect(photo!.id).toMatch(/^[a-f0-9]{32}$/);
  const meta = await sharp(photo!.data).metadata();
  expect([meta.format, meta.width, meta.height]).toEqual(["jpeg", 1600, 1200]);
});

test("drops the photo's hidden details, such as where it was taken", async () => {
  const withExif = await sharp({ create: { width: 100, height: 100, channels: 3, background: "#fff" } })
    .withExif({ IFD0: { Artist: "Someone", Copyright: "Secret place" } })
    .jpeg()
    .toBuffer();
  expect((await sharp(withExif).metadata()).exif).toBeDefined();
  const photo = await processPhoto(new Uint8Array(withExif));
  expect((await sharp(photo!.data).metadata()).exif).toBeUndefined();
});

test("turns down a file that isn't a photo", async () => {
  expect(await processPhoto(new TextEncoder().encode("not a photo"))).toBeNull();
});
