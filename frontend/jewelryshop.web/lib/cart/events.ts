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