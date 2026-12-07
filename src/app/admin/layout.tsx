import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "./actions";
import { adminHref, isLoggedIn } from "./session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

// The admin's own frame: the shop's header, footer and decorations are hidden
// (see .admin in globals.sass), with the admin's navigation in their place
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="admin">
      <Suspense>
        <AdminNav />
      </Suspense>
      {children}
    </div>
  );
}

async function AdminNav() {
  if (!(await isLoggedIn())) return null;
  const links = [
    ["", "Overview"],
    ["/orders", "Orders"],
    ["/customers", "Customers"],
    ["/products", "Products"],
  ];
  return (
    <nav className="admin-nav" aria-label="Admin">
      <ul>
        {links.map(([path, label]) => (
          <li key={label}>
            <Link href={adminHref(path)}>{label}</Link>
          </li>
        ))}
      </ul>
      <div className="admin-nav__end">
        <Link href="/shop" target="_blank" rel="noopener">
          View shop ↗
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="admin-link-button">
            Log out
          </button>
        </form>
      </div>
    </nav>
  );
}
