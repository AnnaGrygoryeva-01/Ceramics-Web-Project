"use client";

import { useActionState, useState } from "react";
import { slugify } from "@/server/application/edit-catalogue";
import type { Collection } from "@/server/domain/catalogue";
import { saveCollectionAction } from "./actions";
import PhotoField from "./PhotoField";

type Props = { initial: Collection; isNew: boolean; uploadUrl: string; saved?: boolean };

export default function CollectionForm({ initial, isNew, uploadUrl, saved }: Props) {
  const [collection, setCollection] = useState(initial);
  const [state, formAction, pending] = useActionState(saveCollectionAction, null);
  const set = (changes: Partial<Collection>) => setCollection((c) => ({ ...c, ...changes }));

  return (
    <form action={formAction} className="admin-form">
      <input type="hidden" name="isNew" value={String(isNew)} />
      <input type="hidden" name="image" value={collection.image ?? ""} />
      {saved && !state && (
        <p className="admin-message" role="status">
          Saved. The shop shows the change now.
        </p>
      )}
      {state && (
        <div className="admin-message admin-danger" role="alert">
          {state.problems.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      )}
      <div className="admin-form__row">
        <div className="field">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            required
            value={collection.name}
            onChange={(e) => set({ name: e.target.value, ...(isNew ? { slug: slugify(e.target.value) } : {}) })}
          />
        </div>
        <div className="field">
          <label htmlFor="slug">Web address</label>
          <input id="slug" name="slug" value={collection.slug} readOnly={!isNew} onChange={(e) => set({ slug: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" name="description" value={collection.description} onChange={(e) => set({ description: e.target.value })} />
      </div>
      <PhotoField
        label="Card photo on the Shop page"
        uploadUrl={uploadUrl}
        path={collection.image ?? ""}
        onPath={(image) => set({ image })}
        aspect={4 / 5} // The Shop page's cards
      />
      <label className="admin-check">
        <input type="checkbox" name="comingSoon" checked={!!collection.comingSoon} onChange={(e) => set({ comingSoon: e.target.checked })} />
        Coming soon: the page shows &ldquo;Coming soon&rdquo; and a waitlist, and its products can&rsquo;t be bought yet
      </label>
      <label className="admin-check">
        <input type="checkbox" name="waitlist" checked={!!collection.waitlist} onChange={(e) => set({ waitlist: e.target.checked })} />
        Waitlist at the end of the page (&ldquo;More products coming soon&rdquo;)
      </label>
      <div className="admin-actions">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Saving…" : isNew ? "Create collection" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
