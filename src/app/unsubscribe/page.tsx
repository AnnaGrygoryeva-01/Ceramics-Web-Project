import type { Metadata } from "next";
import { Suspense } from "react";
import { CONTACT_EMAIL } from "@/lib/contact";
import { isValidUnsubscribe } from "@/server/application/unsubscribe";
import { getUnsubscribeSecret } from "@/server/composition";
import UnsubscribeForm from "./UnsubscribeForm";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

// Where the unsubscribe link in an email leads (see src/server/application/unsubscribe.ts)
export default function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  return (
    <div className="text-page unsubscribe">
      <h1>Unsubscribe</h1>
      {/* The link's details are read inside <Suspense>, so the page can show straight away */}
      <Suspense fallback={<p>Loading…</p>}>
        <Unsubscribe searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Unsubscribe({ searchParams }: Pick<PageProps<"/unsubscribe">, "searchParams">) {
  const { email, token } = await searchParams;
  const valid =
    typeof email === "string" &&
    typeof token === "string" &&
    isValidLink(email, token);

  if (!valid) {
    return (
      <p>
        Sorry, this unsubscribe link isn&rsquo;t complete. Please use the whole link from the email, or email us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and we&rsquo;ll remove you.
      </p>
    );
  }
  return <UnsubscribeForm email={email} token={token} />;
}

function isValidLink(email: string, token: string) {
  try {
    return isValidUnsubscribe(getUnsubscribeSecret(), email, token);
  } catch {
    return false; // No secret set: no link can be checked
  }
}
