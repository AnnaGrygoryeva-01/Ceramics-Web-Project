import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getMediaStore } from "../composition";

// The picture shown when a page is shared (WhatsApp, Instagram, iMessage,
// Facebook...): photos on the left, the name and a line or two on the right,
// on the site's day-sky gradient with its navy ink and logo. 1200 × 630 is the
// shape these apps expect.
export const shareCardSize = { width: 1200, height: 630 };
export const shareCardType = "image/jpeg";

const INK = "#0d2d5e";
const SKY = "linear-gradient(160deg, #c2dcff 0%, #9fb9d6 55%, #7690a2 100%)";

// Gelasio: a free font drawn to match Georgia, the site's font, which can't be
// bundled. Read once, as it never changes.
const fonts = Promise.all([
  readFile(join(process.cwd(), "src/server/og/fonts/gelasio-400.ttf")),
  readFile(join(process.cwd(), "src/server/og/fonts/gelasio-700.ttf")),
]);

// The logo's shape filled with the site's navy, as the header draws it
const logo = readFile(join(process.cwd(), "public/logo-mark.png")).then(async (file) => {
  const { width, height } = await sharp(file).metadata();
  const png = await sharp({ create: { width, height, channels: 4, background: INK } })
    .composite([{ input: file, blend: "dest-in" }])
    .png()
    .toBuffer();
  return { src: dataUrl(png, "image/png"), ratio: width / height };
});

const dataUrl = (buffer: Buffer, type: string) => `data:${type};base64,${buffer.toString("base64")}`;

// A photo's bytes: one uploaded in the admin pages (/media/…), or a file in /public
async function photoFile(path: string) {
  const uploaded = path.match(/^\/media\/([a-f0-9]{32})\./);
  if (uploaded) {
    const photo = await getMediaStore().get(uploaded[1]);
    if (!photo) throw new Error(`No uploaded photo ${path}`);
    return Buffer.from(photo.data);
  }
  return readFile(join(process.cwd(), "public", path));
}

// A photo shrunk to the size it's drawn at, so the card is quick to make.
// Cropped to fill, like the site's cards. Missing photos are left out.
async function photo(path: string, width: number, height: number) {
  try {
    const file = await photoFile(path);
    const jpeg = await sharp(file).resize(width, height, { fit: "cover" }).jpeg({ quality: 85 }).toBuffer();
    return dataUrl(jpeg, "image/jpeg");
  } catch {
    return null;
  }
}

type Card = {
  photos: string[]; // Paths inside /public, side by side; up to three
  title: string;
  lines?: string[]; // e.g. the price, or a description
};

// Cuts long text at a word, so a description fits on the card
export function shorten(text: string, max: number) {
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(" ", max)).replace(/[,.;:]$/, "") + "…";
}

// The card as a share image route's response
export async function renderShareCard(card: Card) {
  return new Response(new Uint8Array(await drawShareCard(card)), {
    headers: { "Content-Type": shareCardType, "Cache-Control": "public, max-age=86400" },
  });
}

// Draws the card. Cached: a card only changes when its product or collection
// does, and the site prerenders these routes, which needs the work cached.
async function drawShareCard({ photos, title, lines = [] }: Card) {
  "use cache";
  const { width, height } = shareCardSize;
  const shown = photos.slice(0, 3);
  const photoWidth = Math.round(height / Math.max(1, shown.length));
  const [[regular, bold], mark, images] = await Promise.all([
    fonts,
    logo,
    Promise.all(shown.map((path) => photo(path, photoWidth, height))),
  ]);
  const found = images.filter((src): src is string => src !== null);

  const png = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", backgroundImage: SKY, color: INK }}>
        {found.length > 0 && (
          <div style={{ display: "flex", width: height, height }}>
            {found.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element -- drawn into an image, not a page
              <img key={src} src={src} width={height / found.length} height={height} alt="" style={{ objectFit: "cover" }} />
            ))}
          </div>
        )}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            padding: "56px 60px",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn into an image, not a page */}
          <img src={mark.src} height={84} width={Math.round(84 * mark.ratio)} alt="" />
          {/* The space round this block keeps it clear of the logo and the address */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16, margin: "24px 0" }}>
            {/* Smaller for long names, so they take two lines at most */}
            <div style={{ fontSize: title.length > 16 ? 48 : 58, fontWeight: 700, lineHeight: 1.12 }}>{title}</div>
            {lines.map((line) => (
              <div key={line} style={{ fontSize: line.length > 40 ? 27 : 36, lineHeight: 1.35 }}>
                {line}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 26, letterSpacing: 1 }}>annagryceramics.com</div>
        </div>
      </div>
    ),
    {
      width,
      height,
      fonts: [
        { name: "Gelasio", data: regular, weight: 400, style: "normal" },
        { name: "Gelasio", data: bold, weight: 700, style: "normal" },
      ],
    },
  );

  // ImageResponse draws a PNG, which for photos is often over 1 MB. WhatsApp
  // won't show previews that large, so it's sent as a JPEG of about 100 KB.
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Uint8Array(jpeg);
}
