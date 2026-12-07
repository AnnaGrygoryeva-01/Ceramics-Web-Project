import { getMediaStore } from "@/server/composition";
import { MAX_UPLOAD_BYTES, processPhoto } from "@/server/application/process-photo";
import { isLoggedIn } from "../session";

// Photo uploads from the product and collection forms. A route of its own rather
// than part of the form's save, so large photos don't need the site-wide limit on
// form submissions raised. Only for a logged-in admin: the login cookie is only
// sent to the admin's secret path, and never with requests from other sites.
export async function POST(request: Request) {
  if (!(await isLoggedIn())) return Response.json({ error: "Please log in again." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) return Response.json({ error: "No photo was sent." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "That photo is too large (over 15 MB)." }, { status: 413 });

  const photo = await processPhoto(new Uint8Array(await file.arrayBuffer()));
  if (!photo) {
    return Response.json({ error: "That file couldn't be read as a photo. Please use a JPEG or PNG." }, { status: 415 });
  }
  await getMediaStore().save(photo.id, { contentType: photo.contentType, data: photo.data }, new Date());
  return Response.json({ path: `/media/${photo.id}.jpg` });
}
