import { NextResponse, type NextRequest } from "next/server";

// The admin pages are built in src/app/admin, but are only reachable at a secret
// path set in ADMIN_PATH: /<secret>/orders shows /admin/orders. Visiting /admin
// directly gets the usual "not found" page, so the admin's address isn't
// guessable. The secret path only hides the door: every admin page and action
// still checks the login (see src/app/admin/session.ts).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secret = process.env.ADMIN_PATH;

  if (secret && (pathname === `/${secret}` || pathname.startsWith(`/${secret}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = `/admin${pathname.slice(secret.length + 1)}`;
    const response = NextResponse.rewrite(url);
    // Keep the admin out of search engines and out of shared caches
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/not-found"; // No such page, so the site's 404 shows
    return NextResponse.rewrite(url, { status: 404 });
  }

  return NextResponse.next();
}

// Skips the site's files and images, which never need it
export const config = {
  matcher: ["/((?!_next/static|_next/image|media/|products/|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|ttf)$).*)"],
};
