import { addItem, createCart, type Cart } from "@/lib/api/carts";
import { clearCartId, getCartId, setCartId } from "./storage";

export async function addToCart(productVariantId: string, quantity: number): Promise<Cart> {
  const request = { productVariantId, quantity };

  // 1) spróbuj użyć istniejącego cartId
  let cartId = getCartId();

  // 2) jeśli brak - utwórz koszyk
  if (!cartId) {
    const cart = await createCart();
    cartId = cart.id;
    setCartId(cartId);
  }

  // 3) dodaj item
  try {
    return await addItem(cartId, request);
  } catch (err: any) {
    // jeśli koszyk wygasł / usunięty / backend zwrócił 404/409 -> reset i spróbuj od nowa
    const status = err?.status ?? err?.response?.status;
    if (status === 404 || status === 409) {
      clearCartId();
      const cart = await createCart();
      setCartId(cart.id);
      return await addItem(cart.id, request);
    }
    throw err;
  }
}
