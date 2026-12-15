"use client";

import { useActionState, useState } from "react";
import { nextPieceSlug, slugify } from "@/server/application/edit-catalogue";
import { FINISHES, MATERIALS, TECHNIQUES } from "@/server/domain/catalogue";
import { saveProductAction } from "./actions";
import type { PieceDraft, ProductDraft, ProductKind } from "./draft";
import PhotoField from "./PhotoField";

type Props = {
  initial: ProductDraft;
  collections: { slug: string; name: string }[];
  // Products with their own stock, which a set can be made from, by collection
  setChoices: { slug: string; name: string; collection: string }[];
  uploadUrl: string;
  saved?: "new" | "1"; // Just created, or just saved
};

const KINDS: { kind: ProductKind; label: string; hint: string }[] = [
  { kind: "single", label: "One product with stock", hint: "e.g. a brush size you have several of" },
  { kind: "pieces", label: "One-of-a-kind pieces", hint: "each piece has its own photo and stock; the customer picks one" },
  { kind: "set", label: "A set", hint: "the customer picks several of your other products, e.g. a set of brushes" },
];

export default function ProductForm({ initial, collections, setChoices, uploadUrl, saved }: Props) {
  const [draft, setDraft] = useState(initial);
  const [slugEdited, setSlugEdited] = useState(!initial.isNew);
  const [state, formAction, pending] = useActionState(saveProductAction, null);
  const message = state
    ? undefined
    : saved === "new"
      ? "Created. The product is now in the shop."
      : saved
        ? "Saved. The shop shows the change now."
        : undefined;

  const set = (changes: Partial<ProductDraft>) => setDraft((d) => ({ ...d, ...changes }));
  const setPhoto = (i: number, changes: Partial<ProductDraft["photos"][number]>) =>
    setDraft((d) => ({ ...d, photos: d.photos.with(i, { ...d.photos[i], ...changes }) }));
  // Swaps a photo with its neighbour, to change the order they're shown in
  const movePhoto = (i: number, by: -1 | 1) =>
    setDraft((d) => {
      const photos = [...d.photos];
      [photos[i], photos[i + by]] = [photos[i + by], photos[i]];
      return { ...d, photos };
    });
  const setPiece = (i: number, changes: Partial<PieceDraft>) =>
    setDraft((d) => ({ ...d, pieces: d.pieces.with(i, { ...d.pieces[i], ...changes }) }));

  function addPiece() {
    setDraft((d) => ({
      ...d,
      pieces: [
        ...d.pieces,
        // The slug is given on saving, once the product's own is final
        { slug: "", label: `No. ${d.pieces.length + 1}`, price: "", size: "", image: "", alt: "", stock: "1" },
      ],
    }));
  }

  // New pieces get their addresses (star-03, ...) just before sending
  function withPieceSlugs(d: ProductDraft): ProductDraft {
    const taken = d.pieces.map((p) => p.slug).filter(Boolean);
    const pieces = d.pieces.map((p) => {
      if (p.slug) return p;
      const slug = nextPieceSlug(d.slug, taken);
      taken.push(slug);
      return { ...p, slug };
    });
    return { ...d, pieces };
  }

  const choices = setChoices.filter((c) => c.collection === draft.collection && c.slug !== draft.slug);

  return (
    <form action={formAction} className="admin-form">
      <input type="hidden" name="draft" value={JSON.stringify(withPieceSlugs(draft))} />

      {message && (
        <p className="admin-message" role="status">
          {message}
        </p>
      )}
      {state && (
        <div className="admin-message admin-danger" role="alert">
          <p>Not saved yet:</p>
          <ul>
            {state.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="admin-form__row">
        <div className="field">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            value={draft.name}
            required
            onChange={(e) =>
              set({ name: e.target.value, ...(slugEdited ? {} : { slug: slugify(e.target.value) }) })
            }
          />
        </div>
        <div className="field">
          <label htmlFor="collection">Collection</label>
          <select id="collection" value={draft.collection} onChange={(e) => set({ collection: e.target.value })}>
            {collections.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="slug">Web address</label>
        <input
          id="slug"
          value={draft.slug}
          readOnly={!draft.isNew}
          onChange={(e) => {
            setSlugEdited(true);
            set({ slug: e.target.value });
          }}
        />
      </div>
      <p className="admin-form__hint">
        {draft.isNew
          ? "Made from the name. It can't be changed later, as it's in links and customers' carts."
          : "Can't be changed: it's in links and customers' carts."}
      </p>

      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" value={draft.description} onChange={(e) => set({ description: e.target.value })} />
      </div>

      <fieldset>
        <legend>Kind of product</legend>
        {KINDS.map(({ kind, label, hint }) => (
          <label key={kind} className="admin-check">
            <input type="radio" name="kind" checked={draft.kind === kind} onChange={() => set({ kind })} />
            <span>
              {label} <span className="admin-muted">({hint})</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="admin-form__row">
        <div className="field">
          <label htmlFor="price">{draft.kind === "pieces" ? "Price (for pieces without their own)" : "Price (£)"}</label>
          <input id="price" inputMode="decimal" placeholder="9.50" value={draft.price} onChange={(e) => set({ price: e.target.value })} />
        </div>
        {draft.kind === "single" && (
          <div className="field">
            <label htmlFor="stock">Stock</label>
            <input id="stock" inputMode="numeric" value={draft.stock} onChange={(e) => set({ stock: e.target.value })} />
          </div>
        )}
        {draft.kind !== "set" && (
          <div className="field">
            <label htmlFor="size">Size</label>
            <input id="size" placeholder="6 × 7 cm" value={draft.size} onChange={(e) => set({ size: e.target.value })} />
          </div>
        )}
      </div>

      <fieldset>
        <legend>Details</legend>
        <p className="admin-form__hint">
          Shown under &ldquo;Details&rdquo; on the product&rsquo;s page, with the size. Leave them empty to show none.
        </p>
        <div className="admin-form__row">
          <div className="field">
            <label htmlFor="material">Material</label>
            <select id="material" value={draft.material} onChange={(e) => set({ material: e.target.value })}>
              <option value="">None</option>
              {MATERIALS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="finish">Finish</label>
            <select id="finish" value={draft.finish} onChange={(e) => set({ finish: e.target.value })}>
              <option value="">None</option>
              {FINISHES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>
        <p className="admin-form__hint">Technique (tick all that apply):</p>
        <div className="admin-form__row">
          {TECHNIQUES.map((t) => (
            <label key={t} className="admin-check">
              <input
                type="checkbox"
                checked={draft.technique.includes(t)}
                onChange={(e) =>
                  set({
                    // Kept in the list's order, so it reads the same however it was ticked
                    technique: TECHNIQUES.filter((x) => (x === t ? e.target.checked : draft.technique.includes(x))),
                  })
                }
              />
              {t}
            </label>
          ))}
        </div>
      </fieldset>

      <PhotoField
        label={draft.kind === "pieces" ? "Main photo (optional: the first piece's is used if empty)" : "Photo"}
        uploadUrl={uploadUrl}
        path={draft.image}
        onPath={(image) => set({ image })}
        alt={{ value: draft.alt, onChange: (alt) => set({ alt }) }}
      />

      <fieldset>
        <legend>More photos</legend>
        <p className="admin-form__hint">
          Shown on the product&rsquo;s page after the main photo{draft.kind === "pieces" ? " and the pieces" : ""}, e.g.
          the back, a close-up, or the piece in use. The shop&rsquo;s cards keep showing the main photo.
        </p>
        {draft.photos.map((photo, i) => (
          <div key={i} className="admin-piece">
            <div className="admin-piece__head">
              <strong>{draft.kind === "pieces" ? `Extra photo ${i + 1}` : `Photo ${i + 2}`}</strong>
              <span className="admin-actions">
                <button type="button" className="admin-link-button" disabled={i === 0} onClick={() => movePhoto(i, -1)}>
                  Move up
                </button>
                <button
                  type="button"
                  className="admin-link-button"
                  disabled={i === draft.photos.length - 1}
                  onClick={() => movePhoto(i, 1)}
                >
                  Move down
                </button>
                <button
                  type="button"
                  className="admin-link-button"
                  onClick={() => set({ photos: draft.photos.filter((_, j) => j !== i) })}
                >
                  Remove
                </button>
              </span>
            </div>
            <PhotoField
              label="Photo"
              uploadUrl={uploadUrl}
              path={photo.image}
              onPath={(image) => setPhoto(i, { image })}
              alt={{ value: photo.alt, onChange: (alt) => setPhoto(i, { alt }) }}
            />
          </div>
        ))}
        <button type="button" className="button" onClick={() => set({ photos: [...draft.photos, { image: "", alt: "" }] })}>
          Add a photo
        </button>
      </fieldset>

      {draft.kind === "pieces" && (
        <fieldset>
          <legend>Pieces</legend>
          {draft.pieces.map((piece, i) => (
            <div key={i} className="admin-piece">
              <div className="admin-piece__head">
                <strong>{piece.label || `Piece ${i + 1}`}</strong>
                <button
                  type="button"
                  className="admin-link-button"
                  onClick={() => set({ pieces: draft.pieces.filter((_, j) => j !== i) })}
                >
                  Remove
                </button>
              </div>
              <div className="admin-form__row">
                <div className="field">
                  <label htmlFor={`piece-${i}-label`}>Label</label>
                  <input id={`piece-${i}-label`} value={piece.label} onChange={(e) => setPiece(i, { label: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor={`piece-${i}-price`}>Own price (£)</label>
                  <input
                    id={`piece-${i}-price`}
                    inputMode="decimal"
                    placeholder="optional"
                    value={piece.price}
                    onChange={(e) => setPiece(i, { price: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`piece-${i}-stock`}>Stock</label>
                  <input
                    id={`piece-${i}-stock`}
                    inputMode="numeric"
                    value={piece.stock}
                    onChange={(e) => setPiece(i, { stock: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`piece-${i}-size`}>Size</label>
                  <input id={`piece-${i}-size`} value={piece.size} onChange={(e) => setPiece(i, { size: e.target.value })} />
                </div>
              </div>
              <PhotoField
                label="Photo of this piece"
                uploadUrl={uploadUrl}
                path={piece.image}
                onPath={(image) => setPiece(i, { image })}
                alt={{ value: piece.alt, onChange: (alt) => setPiece(i, { alt }) }}
              />
            </div>
          ))}
          <button type="button" className="button" onClick={addPiece}>
            Add a piece
          </button>
        </fieldset>
      )}

      {draft.kind === "set" && (
        <fieldset>
          <legend>Set</legend>
          <div className="admin-form__row">
            <div className="field">
              <label htmlFor="set-count">How many the customer picks</label>
              <input
                id="set-count"
                inputMode="numeric"
                value={draft.set.count}
                onChange={(e) => set({ set: { ...draft.set, count: e.target.value } })}
              />
            </div>
            <div className="field">
              <label htmlFor="set-label">Each pick is called</label>
              <input
                id="set-label"
                placeholder="Brush"
                value={draft.set.label}
                onChange={(e) => set({ set: { ...draft.set, label: e.target.value } })}
              />
            </div>
          </div>
          <p className="admin-form__hint">Picked from these products in the same collection, with the name shown for each:</p>
          {choices.length === 0 && <p className="admin-muted">This collection has no products with their own stock to pick from.</p>}
          {choices.map((choice) => {
            const shown = Object.entries(draft.set.values).find(([, slug]) => slug === choice.slug)?.[0];
            const values = Object.fromEntries(Object.entries(draft.set.values).filter(([, slug]) => slug !== choice.slug));
            return (
              <div key={choice.slug} className="admin-form__row">
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={shown !== undefined}
                    onChange={(e) =>
                      set({
                        set: {
                          ...draft.set,
                          values: e.target.checked ? { ...values, [choice.name]: choice.slug } : values,
                        },
                      })
                    }
                  />
                  {choice.name}
                </label>
                {shown !== undefined && (
                  <input
                    aria-label={`Name shown for ${choice.name}`}
                    value={shown}
                    onChange={(e) => set({ set: { ...draft.set, values: { ...values, [e.target.value]: choice.slug } } })}
                  />
                )}
              </div>
            );
          })}
        </fieldset>
      )}

      <div className="admin-actions">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Saving…" : draft.isNew ? "Create product" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
