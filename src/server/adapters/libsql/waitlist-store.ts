import { eq, sql } from "drizzle-orm";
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
        // No row comes back when they were already on the list
        const rows = await insert.onConflictDoNothing().returning({ createdAt: waitlist.createdAt });
        return { added: rows.length > 0 };
      }
      const [row] = await insert
        .onConflictDoUpdate({
          target: [waitlist.email, waitlist.collection],
          set: { promoEmails: true, promoConsentAt: sql`coalesce(${waitlist.promoConsentAt}, excluded.promo_consent_at)` },
        })
        .returning({ createdAt: waitlist.createdAt });
      // An existing row keeps the time they first joined
      return { added: row.createdAt.getTime() === at.getTime() };
    },

    async remove(email) {
      await db.delete(waitlist).where(eq(waitlist.email, email));
    },
  };
}
