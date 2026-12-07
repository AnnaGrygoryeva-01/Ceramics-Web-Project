"use client";

import { useActionState } from "react";
import { deleteProductAction } from "./actions";

// Asks first. Orders keep their own copy of the name and price, so deleting a
// product never changes past orders.
export default function DeleteProduct({ slug, name }: { slug: string; name: string }) {
  const [state, formAction, pending] = useActionState(deleteProductAction, null);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!confirm(`Delete "${name}" from the shop? Past orders keep their details.`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="slug" value={slug} />
      {state && !state.ok && (
        <div className="admin-message admin-danger" role="alert">
          {state.problems.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      )}
      <button type="submit" className="admin-link-button admin-danger" disabled={pending}>
        {pending ? "Deleting…" : "Delete this product"}
      </button>
    </form>
  );
}
