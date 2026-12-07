import { getMediaStore } from "@/server/composition";

// Photos uploaded in the admin pages, e.g. /media/3f9c….jpg. Each upload gets a
// new name, so a photo at a given address never changes and browsers can keep it.
export async function GET(_request: Request, context: RouteContext<"/media/[file]">) {
  const { file } = await context.params;
  const id = file.replace(/\.[a-z]+$/, "");
  if (!/^[a-f0-9]{32}$/.test(id)) return new Response("Not found", { status: 404 });

  const photo = await getMediaStore().get(id);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo.data), {
    headers: { "Content-Type": photo.contentType, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
