import { addItem, createCartAndAddItem, type CartResponse } from "@/lib/api/carts";
import { clearCartId, getCartId, setCartId } from "./storage";

export async function addToCart(productVariantId: string, quantity: number): Promise<CartResponse> {
  const request = { productVariantId, quantity };
  const cartId = getCartId();

  if (!cartId) {
    const cart = await createCartAndAddItem(request);
    setCartId(cart.id);
    return cart;
  }

  try {
    return await addItem(cartId, request);
  } catch (err: any) {
    const status = err?.status ?? err?.response?.status;

    if (status === 404 || status === 409) {
      clearCartId();
      const cart = await createCartAndAddItem(request);
      setCartId(cart.id);
      return cart;
    }

    throw err;
  }
}
