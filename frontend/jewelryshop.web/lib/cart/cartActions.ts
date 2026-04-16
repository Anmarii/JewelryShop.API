// lib/cart/cartActions.ts
import { addItemToCurrent, type Cart } from "@/features/cart/api";
import { emitCartUpdated } from "@/lib/cart/events";

type CartConflictPayload = {
  message?: string;
  available?: number;
  currentInCart?: number;
  maxAdditional?: number;
};

export class CartConflictError extends Error {
  available?: number;
  currentInCart?: number;
  maxAdditional?: number;

  constructor(message: string, available?: number, currentInCart?: number, maxAdditional?: number) {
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
    (typeof e === "object" && e != null && "name" in e && (e as { name?: string }).name === "CartConflictError")
  );
}

function tryParseApiJson(message: string): CartConflictPayload | null {
  try {
    return JSON.parse(message) as CartConflictPayload;
  } catch {
    return null;
  }
}

// cookie-only: backend identyfikuje koszyk przez HttpOnly cookie cart_id
export async function addToCart(productVariantId: string, quantity: number): Promise<Cart> {
  try {
    const cart = await addItemToCurrent({ productVariantId, quantity });
    emitCartUpdated(cart.totalQuantity);
    return cart;
  } catch (e: unknown) {
    const payload =
      typeof e === "object" && e !== null && "message" in e && typeof e.message === "string"
        ? tryParseApiJson(e.message)
        : null;

    // Twoje API przy NotEnoughStockException zwraca: { message, available, currentInCart, maxAdditional }
    if (payload && (payload.available !== undefined || payload.maxAdditional !== undefined)) {
      throw new CartConflictError(
        payload.message ?? "Konflikt koszyka",
        payload.available,
        payload.currentInCart,
        payload.maxAdditional
      );
    }

    throw e;
  }
}