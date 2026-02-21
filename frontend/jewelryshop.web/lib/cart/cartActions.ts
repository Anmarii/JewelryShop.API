// cartActions.ts
import { clearCartId, getCartId, setCartId } from "@/lib/cart/storage";
import { createCart, addItem } from "@/lib/api/carts";

export class CartConflictError extends Error {
  available?: number;
  currentInCart?: number;
  maxAdditional?: number;

  constructor(
    message: string,
    available?: number,
    currentInCart?: number,
    maxAdditional?: number
  ) {
    super(message);
    this.name = "CartConflictError";
    this.available = available;
    this.currentInCart = currentInCart;
    this.maxAdditional = maxAdditional;
  }
}

export function isCartConflictError(e: unknown): e is CartConflictError {
  return (
    e instanceof CartConflictError ||
    (typeof e === "object" &&
      e != null &&
      (e as any).name === "CartConflictError")
  );
}

export async function addToCart(productVariantId: string, quantity: number) {
  let cartId = getCartId();

  // 1) brak koszyka -> utwórz
  if (!cartId) {
    const created = await createCart();
    cartId = created.id;
    setCartId(cartId);
  }

  try {
    await addItem(cartId, { productVariantId, quantity });
    return { cartId };
  } catch (err: any) {
    const status = err?.status; // zależy jak opakowujesz fetch
    const body = err?.body;     // jw.

    // 2) 404 -> koszyk nie istnieje => odtwarzamy
    if (status === 404) {
      clearCartId();
      const created = await createCart();
      cartId = created.id;
      setCartId(cartId);
      await addItem(cartId, { productVariantId, quantity });
      return { cartId };
    }

    // 3) 409 -> konflikt (stock) => NIE ruszamy koszyka
    if (status === 409) {
      throw new CartConflictError(
        body?.message ?? "Not enough stock.",
        body?.available,
        body?.currentInCart,
        body?.maxAdditional
      );
    }

    // 4) inne błędy -> puszczamy dalej
    throw err;
  }
}