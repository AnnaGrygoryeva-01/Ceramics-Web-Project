type Props = {
  name: string;
  qty: number; // In the cart with the current picks
  inCart: number; // In the cart with any picks
  loading: boolean; // Stock isn't known yet
  soldOut: boolean;
  available: boolean; // One more can be added
  unavailable: string; // Why one can't be added, e.g. "All in your cart"
  onAdd: () => void;
  onRemoveOne: () => void;
};

export default function AddToCartControls(props: Props) {
  const { name, qty, inCart, loading, soldOut, available, unavailable, onAdd, onRemoveOne } = props;

  if (qty > 0) {
    return (
      <div className="cart-stepper" role="group" aria-label={`${name} in your cart`}>
        <button type="button" aria-label="Remove one" onClick={onRemoveOne}>
          −
        </button>
        <span aria-live="polite">{qty} in your cart</span>
        <button
          type="button"
          aria-label="Add one more"
          title={available || loading ? undefined : "No more in stock"}
          disabled={!available}
          onClick={onAdd}
        >
          +
        </button>
      </div>
    );
  }

  // Nothing left: just say so, rather than show a button that can't be used
  if (soldOut) return <p className="sold-out-text">Sold out</p>;

  // Other picks of a set (or other pieces) already in the cart make the label longer
  const withCount = inCart > 0;
  return (
    <button
      type="button"
      className={withCount ? "add-to-cart add-to-cart--with-count" : "add-to-cart"}
      disabled={!available}
      onClick={onAdd}
    >
      {/* Until the stock loads, say so rather than offer something that may be sold out */}
      {loading ? "Loading…" : available ? "Add to cart" : unavailable}
      {/* Other picks of a set already in the cart */}
      {withCount && ` (${inCart} in your cart)`}
    </button>
  );
}
