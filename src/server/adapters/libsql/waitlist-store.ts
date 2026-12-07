import { sql } from "drizzle-orm";
import type { WaitlistEntry, WaitlistStore } from "../../ports/waitlist";
import type { Database } from "./client";
import { waitlist } from "./schema";

export function createWaitlistStore(db: Database): WaitlistStore {
  return {
    async join({ email, collection, promoEmails, at }: WaitlistEntry) {
      const insert = db.insert(waitlist).values({
        email,
        collection,
        promoEmails,
        promoConsentAt: promoEmails ? at : null,
        createdAt: at,
      });
      // Already on the list: say yes to promo emails if ticked now, keeping the
      // first time they agreed. Not ticked: leave the row as it is.
      if (!promoEmails) {
        await insert.onConflictDoNothing();
        return;
      }
      await insert.onConflictDoUpdate({
        target: [waitlist.email, waitlist.collection],
        set: { promoEmails: true, promoConsentAt: sql`coalesce(${waitlist.promoConsentAt}, excluded.promo_consent_at)` },
      });
    },
  };
}
