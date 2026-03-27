"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  addItemToCurrent,
  getCurrentCart,
  removeCurrentCartItem,
  updateCurrentCartItemQuantity,
  validateCurrentCart,
} from "@/features/cart/api";
import {
  mapCartDtoToViewModel,
  mapValidationDtoToViewModel,
  mapValidationToIssuesByVariant,
} from "@/features/cart/mappers";
import type { CartValidationViewModel, CartViewModel, UseCartResult } from "@/features/cart/types.ts";
import { emitCartUpdated } from "@/lib/cart/events";

export function useCart(): UseCartResult {
  const router = useRouter();

  const [cart, setCart] = useState<CartViewModel | null>(null);
  const [validation, setValidation] = useState<CartValidationViewModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);

    try {
      const [cartDto, validationDto] = await Promise.all([getCurrentCart(), validateCurrentCart()]);
      const mappedCart = mapCartDtoToViewModel(cartDto);
      const mappedValidation = mapValidationDtoToViewModel(validationDto);

      setCart(mappedCart);
      setValidation(mappedValidation);
      emitCartUpdated(mappedCart.totalQuantity);
    } catch (error) {
      console.error(error);
      setCart(null);
      setValidation(null);
      setMessage("Nie udało się załadować koszyka.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const updateQuantity = useCallback(async (variantId: string, quantity: number) => {
    if (!Number.isFinite(quantity) || quantity < 1) return;

    setMessage(null);

    try {
      const updatedCartDto = await updateCurrentCartItemQuantity(variantId, quantity);
      const nextValidationDto = await validateCurrentCart();

      const mappedCart = mapCartDtoToViewModel(updatedCartDto);
      setCart(mappedCart);
      setValidation(mapValidationDtoToViewModel(nextValidationDto));
      emitCartUpdated(mappedCart.totalQuantity);
    } catch (error) {
      console.error(error);
      setMessage("Nie udało się zmienić ilości. Sprawdź dostępność produktu.");
    }
  }, []);

  const removeItem = useCallback(async (variantId: string) => {
    setMessage(null);

    try {
      const updatedCartDto = await removeCurrentCartItem(variantId);
      const nextValidationDto = await validateCurrentCart();

      const mappedCart = mapCartDtoToViewModel(updatedCartDto);
      setCart(mappedCart);
      setValidation(mapValidationDtoToViewModel(nextValidationDto));
      emitCartUpdated(mappedCart.totalQuantity);
    } catch (error) {
      console.error(error);
      setMessage("Nie udało się usunąć pozycji z koszyka.");
    }
  }, []);

  const addItem = useCallback(async (variantId: string, quantity: number) => {
    if (!Number.isFinite(quantity) || quantity < 1) return;

    setMessage(null);

    try {
      const updatedCartDto = await addItemToCurrent({ productVariantId: variantId, quantity });
      const nextValidationDto = await validateCurrentCart();

      const mappedCart = mapCartDtoToViewModel(updatedCartDto);
      setCart(mappedCart);
      setValidation(mapValidationDtoToViewModel(nextValidationDto));
      emitCartUpdated(mappedCart.totalQuantity);
    } catch (error) {
      console.error(error);
      setMessage("Nie udało się dodać produktu do koszyka.");
    }
  }, []);

  const checkout = useCallback(async () => {
    setMessage(null);

    try {
      const nextValidationDto = await validateCurrentCart();
      const mappedValidation = mapValidationDtoToViewModel(nextValidationDto);

      setValidation(mappedValidation);

      if (!mappedValidation.isValid) {
        setMessage("Przed checkoutem popraw ilości lub usuń niedostępne produkty.");
        return;
      }

      router.push("/checkout");
    } catch (error) {
      console.error(error);
      setMessage("Nie udało się przejść do checkoutu.");
    }
  }, [router]);

  const issuesByVariant = useMemo(() => mapValidationToIssuesByVariant(validation), [validation]);

  return {
    cart,
    validation,
    issuesByVariant,
    isLoading,
    message,
    refresh,
    updateQuantity,
    removeItem,
    addItem,
    checkout,
  };
}
