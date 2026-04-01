"use client";

import { useEffect, useMemo, useState } from "react";

import {
  checkoutOrder,
  getCheckoutPrefill,
  getCurrentCart,
  getMeProfile,
  getShippingMethods,
  startPayment,
  validateCurrentCart,
} from "@/features/checkout/api";
import { initialForm, mapPrefillToForm } from "@/features/checkout/mappers";
import type { AddressForm, PaymentProvider, UseCheckoutResult } from "@/features/checkout/types.ts";

const blockingIssueCodes = new Set(["VARIANT_NOT_FOUND", "INACTIVE_PRODUCT", "OUT_OF_STOCK", "QTY_EXCEEDS_STOCK"]);

function hasValue(value: string) {
  return value.trim().length > 0;
}

export function useCheckout(): UseCheckoutResult {
  const [cart, setCart] = useState<UseCheckoutResult["cart"]>(null);
  const [methods, setMethods] = useState<UseCheckoutResult["methods"]>([]);
  const [validation, setValidation] = useState<UseCheckoutResult["validation"]>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [hasSavedAddress, setHasSavedAddress] = useState(false);
  const [useSavedAddress, setUseSavedAddress] = useState(false);
  const [saveAsDefaultAddress, setSaveAsDefaultAddress] = useState(true);
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>("Stripe");
  const [form, setForm] = useState(initialForm);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [cartData, cartValidation, shippingMethods, meResult, checkoutPrefill] = await Promise.all([
          getCurrentCart(),
          validateCurrentCart(),
          getShippingMethods(),
          getMeProfile().catch(() => null),
          getCheckoutPrefill().catch(() => undefined),
        ]);

        if (!active) return;

        setForm((previous) => mapPrefillToForm(checkoutPrefill, meResult, previous, shippingMethods[0]?.code || ""));
        setPendingOrderId(checkoutPrefill?.pendingOrderId ?? null);
        setCart(cartData);
        setValidation(cartValidation);
        setMethods(shippingMethods);
        setIsLoggedIn(Boolean(meResult));
        setHasSavedAddress(Boolean(meResult?.defaultAddress));
        setUseSavedAddress(Boolean(meResult?.defaultAddress));
      } catch (error) {
        console.error(error);
        if (!active) return;
        setMessage("Nie udało się załadować checkoutu.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, []);

  const selectedShippingPrice = useMemo(
    () => methods.find((method) => method.code === form.shippingMethodCode)?.price ?? 0,
    [methods, form.shippingMethodCode]
  );

  const subtotal = cart?.total ?? 0;
  const total = subtotal + selectedShippingPrice;

  const isShippingValid = useMemo(() => {
    const a = form.shippingAddress;
    return [form.email, form.shippingMethodCode, a.fullName, a.line1, a.postalCode, a.city, a.country].every(hasValue);
  }, [form]);

  const isBillingValid = useMemo(() => {
    if (billingSameAsShipping) return true;

    const a = form.billingAddress;
    return [a.fullName, a.line1, a.postalCode, a.city, a.country].every(hasValue);
  }, [billingSameAsShipping, form.billingAddress]);

  const isFormValid = useMemo(() => {
    if (isLoggedIn && hasSavedAddress && useSavedAddress) {
      return [form.email, form.shippingMethodCode].every(hasValue);
    }

    return isShippingValid && isBillingValid;
  }, [isBillingValid, isLoggedIn, isShippingValid, form.email, form.shippingMethodCode, hasSavedAddress, useSavedAddress]);

  const isCheckoutBlocked = !cart || cart.items.length === 0 || !validation?.isValid || !isFormValid;

  const checkoutBlockingReasons = useMemo(() => {
    const reasons = new Set<string>();

    if (!cart || cart.items.length === 0) reasons.add("Koszyk jest pusty.");
    if (!isFormValid) reasons.add("Uzupełnij wymagane dane kontaktowe i adresowe.");

    if (cart && validation && !validation.isValid) {
      for (const item of validation.items) {
        const productName = cart.items.find((entry) => entry.productVariantId === item.productVariantId)?.productName ?? "Produkt";

        for (const issue of item.issues ?? []) {
          if (blockingIssueCodes.has(issue.code)) {
            reasons.add(`${productName}: ${issue.message}`);
          }
        }
      }
    }

    return [...reasons];
  }, [cart, isFormValid, validation]);

  const setAddressField = (type: "shippingAddress" | "billingAddress", field: keyof AddressForm, value: string) => {
    setForm((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        [field]: value,
      },
    }));
  };

  const submitOrder = async () => {
    if (isCheckoutBlocked) return;

    setSubmitting(true);
    setMessage(null);

    try {
      const latestValidation = await validateCurrentCart();
      setValidation(latestValidation);

      if (!latestValidation.isValid) {
        setMessage("Koszyk zmienił się (np. brak stanu). Popraw pozycje i spróbuj ponownie.");
        setSubmitting(false);
        return;
      }

      if (pendingOrderId) {
        const payment = await startPayment(pendingOrderId, paymentProvider);
        window.location.href = payment.redirectUrl;
        return;
      }

      const shippingAddress = form.shippingAddress;
      const billingAddress = billingSameAsShipping ? form.shippingAddress : form.billingAddress;
      const shouldUseSaved = isLoggedIn && hasSavedAddress && useSavedAddress;

      const order = await checkoutOrder({
        customerEmail: form.email.trim().toLowerCase(),
        customerName: shippingAddress.fullName.trim() || null,
        shippingMethodCode: form.shippingMethodCode,
        useDefaultAddress: shouldUseSaved,
        saveAsDefaultAddress: isLoggedIn && !shouldUseSaved && saveAsDefaultAddress,
        billingAddress: {
          fullName: billingAddress.fullName,
          company: billingAddress.company || null,
          line1: billingAddress.line1,
          postalCode: billingAddress.postalCode,
          city: billingAddress.city,
          country: billingAddress.country,
          phone: billingAddress.phone || null,
        },
        shippingAddress: {
          fullName: shippingAddress.fullName,
          company: shippingAddress.company || null,
          line1: shippingAddress.line1,
          postalCode: shippingAddress.postalCode,
          city: shippingAddress.city,
          country: shippingAddress.country,
          phone: shippingAddress.phone || null,
        },
      });

      const payment = await startPayment(order.id, paymentProvider);
      window.location.href = payment.redirectUrl;
    } catch (error: unknown) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "Nie udało się rozpocząć płatności.");
      setSubmitting(false);
    }
  };

  return {
    cart,
    methods,
    validation,
    loading,
    submitting,
    message,
    isLoggedIn,
    hasSavedAddress,
    useSavedAddress,
    saveAsDefaultAddress,
    billingSameAsShipping,
    paymentProvider,
    form,
    pendingOrderId,
    selectedShippingPrice,
    subtotal,
    total,
    isCheckoutBlocked,
    checkoutBlockingReasons,
    setUseSavedAddress,
    setSaveAsDefaultAddress,
    setBillingSameAsShipping,
    setPaymentProvider,
    setShippingMethodCode: (value) => setForm((prev) => ({ ...prev, shippingMethodCode: value })),
    setEmail: (value) => setForm((prev) => ({ ...prev, email: value })),
    setShippingField: (field, value) => setAddressField("shippingAddress", field, value),
    setBillingField: (field, value) => setAddressField("billingAddress", field, value),
    submitOrder,
  };
}
