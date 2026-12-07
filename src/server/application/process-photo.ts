import { randomBytes } from "node:crypto";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

// An uploaded photo made ready for the shop: turned the right way up, no more
// than 1600 px on its longest side, saved as JPEG. Re-saving drops everything
// else in the file, including where the photo was taken (GPS). Null if the file
// isn't a photo sharp can read.
export async function processPhoto(file: Uint8Array) {
  try {
    const data = await sharp(file)
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return { id: randomBytes(16).toString("hex"), contentType: "image/jpeg", data: new Uint8Array(data) };
  } catch {
    return null;
  }
}
