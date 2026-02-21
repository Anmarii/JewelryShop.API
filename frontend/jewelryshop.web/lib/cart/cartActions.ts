// cartActions.ts
import { clearCartId, getCartId, setCartId } from "@/lib/cart/storage";
import { createCart, addItem } from "@/lib/api/carts";
import { emitCartUpdated }   from "./events";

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
  const namedError =e as {name?:string};
  return (
    e instanceof CartConflictError ||
    (typeof e === "object" &&
      e != null &&
      namedError.name === "CartConflictError")
  );
}

type ApiErrorShape = {
  status?: number;
  body?: {
    message?: string;
    available?: number;
    currentInCart?: number;
    maxAdditional?: number;
  };
};


export async function addToCart(productVariantId: string, quantity: number) {
  let cartId = getCartId();

  // 1) brak koszyka -> utwórz
  if (!cartId) {
    const created = await createCart();
    cartId = created.id;
    setCartId(cartId);
  }

  try {
    const cart = await addItem(cartId, { productVariantId, quantity });
    emitCartUpdated(cart.totalQuantity);
    return { cartId };
   } catch (err: unknown) {
    const parsedError = (err as ApiErrorShape) ?? {};
    const status = parsedError.status;
    const body = parsedError.body;

    // 2) 404 -> koszyk nie istnieje => odtwarzamy
    if (status === 404) {
      clearCartId();
      const created = await createCart();
      cartId = created.id;
      setCartId(cartId);
      const cart = await addItem(cartId, { productVariantId, quantity });
      emitCartUpdated(cart.totalQuantity);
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