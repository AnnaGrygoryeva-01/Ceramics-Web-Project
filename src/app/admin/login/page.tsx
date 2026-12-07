import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { adminHref, isLoggedIn } from "../session";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

// Already logged in: straight to the admin
async function Login() {
  if (await isLoggedIn()) redirect(adminHref());
  return <LoginForm />;
}
