export const CART_UPDATED_EVENT = "cart:updated";

export type CartUpdatedDetail = {
  totalQuantity: number;
};

export function emitCartUpdated(totalQuantity: number) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent<CartUpdatedDetail>(CART_UPDATED_EVENT, {
      detail: { totalQuantity },
    }),
  );
}

export function subscribeCartUpdated(handler: (detail: CartUpdatedDetail) => void): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<CartUpdatedDetail>;
    handler(customEvent.detail);
  };

  window.addEventListener(CART_UPDATED_EVENT, listener);

  return () => {
    window.removeEventListener(CART_UPDATED_EVENT, listener);
  };
}