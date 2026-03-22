"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import {
  getCurrentCart,
  validateCurrentCart,
  type Cart,
  type CartValidationIssue,
  type ValidateCartResponse,
} from "@/lib/api/carts";
import { checkoutOrder, getCheckoutPrefill, getShippingMethods, type ShippingMethodDto } from "@/lib/api/orders";
import { formatMoney } from "@/lib/format/money";
import { getMeProfile } from "@/lib/api/me";
import { startPayment, type PaymentProvider } from "@/lib/api/payments";

const blockingIssueCodes = new Set([
  "VARIANT_NOT_FOUND",
  "INACTIVE_PRODUCT",
  "OUT_OF_STOCK",
  "QTY_EXCEEDS_STOCK",
]);

function isBlockingIssue(issue: CartValidationIssue) {
  return blockingIssueCodes.has(issue.code);
}

function getProductNameByVariantId(cart: Cart, productVariantId: string): string {
  return (
    cart.items.find((item) => item.productVariantId === productVariantId)?.productName ??
    "Produkt"
  );
}

type AddressForm = {
  fullName: string;
  company: string;
  phone: string;
  line1: string;
  postalCode: string;
  city: string;
  country: string;
};

type CheckoutForm = {
  email: string;
  shippingMethodCode: string;
  shippingAddress: AddressForm;
  billingAddress: AddressForm;
};

const initialAddress: AddressForm = {
  fullName: "",
  company: "",
  phone: "",
  line1: "",
  postalCode: "",
  city: "",
  country: "PL",
};

const initialForm: CheckoutForm = {
  email: "",
  shippingMethodCode: "",
  shippingAddress: { ...initialAddress },
  billingAddress: { ...initialAddress },
};

export default function CheckoutPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [methods, setMethods] = useState<ShippingMethodDto[]>([]);
  const [validation, setValidation] = useState<ValidateCartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [hasSavedAddress, setHasSavedAddress] = useState(false);
  const [useSavedAddress, setUseSavedAddress] = useState(false);
  const [saveAsDefaultAddress, setSaveAsDefaultAddress] = useState(true);
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>("Stripe");
  const [form, setForm] = useState<CheckoutForm>(initialForm);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCheckoutData() {
      try {
        const [cartData, cartValidation, shippingMethods, meResult, checkoutPrefill] = await Promise.all([
          getCurrentCart(),
          validateCurrentCart(),
          getShippingMethods(),
          getMeProfile().catch(() => null),
          getCheckoutPrefill().catch(() => undefined),
        ]);

        if (!active) return;

        const defaultAddress = meResult?.defaultAddress;
setPendingOrderId(checkoutPrefill?.pendingOrderId ?? null);

        const orderShippingAddress = checkoutPrefill?.shippingAddress;
        const orderBillingAddress = checkoutPrefill?.billingAddress;

        const prefilledShippingAddress: AddressForm = {
          fullName: orderShippingAddress?.fullName || defaultAddress?.fullName || meResult?.displayName || "",
          company: orderShippingAddress?.company || defaultAddress?.company || "",
          phone: orderShippingAddress?.phone || defaultAddress?.phone || meResult?.phoneNumber || "",
          line1: orderShippingAddress?.line1 || defaultAddress?.line1 || "",
          postalCode: orderShippingAddress?.postalCode || defaultAddress?.postalCode || "",
          city: orderShippingAddress?.city || defaultAddress?.city || "",
          country: orderShippingAddress?.country || defaultAddress?.country || "PL",
        };

        const prefilledBillingAddress: AddressForm = {
          fullName: orderBillingAddress?.fullName || prefilledShippingAddress.fullName,
          company: orderBillingAddress?.company || prefilledShippingAddress.company,
          phone: orderBillingAddress?.phone || prefilledShippingAddress.phone,
          line1: orderBillingAddress?.line1 || prefilledShippingAddress.line1,
          postalCode: orderBillingAddress?.postalCode || prefilledShippingAddress.postalCode,
          city: orderBillingAddress?.city || prefilledShippingAddress.city,
          country: orderBillingAddress?.country || prefilledShippingAddress.country,
        };

        setForm((prev) => ({
          ...prev,
          shippingMethodCode:
            prev.shippingMethodCode || checkoutPrefill?.shippingMethodCode || shippingMethods[0]?.code || "",
          email: prev.email || checkoutPrefill?.customerEmail || meResult?.email || "",
          shippingAddress: {
            fullName: prev.shippingAddress.fullName || prefilledShippingAddress.fullName,
            company: prev.shippingAddress.company || prefilledShippingAddress.company,
            phone: prev.shippingAddress.phone || prefilledShippingAddress.phone,
            line1: prev.shippingAddress.line1 || prefilledShippingAddress.line1,
            postalCode: prev.shippingAddress.postalCode || prefilledShippingAddress.postalCode,
            city: prev.shippingAddress.city || prefilledShippingAddress.city,
            country: prev.shippingAddress.country || prefilledShippingAddress.country,
          },
          billingAddress: {
            fullName: prev.billingAddress.fullName || prefilledBillingAddress.fullName,
            company: prev.billingAddress.company || prefilledBillingAddress.company,
            phone: prev.billingAddress.phone || prefilledBillingAddress.phone,
            line1: prev.billingAddress.line1 || prefilledBillingAddress.line1,
            postalCode: prev.billingAddress.postalCode || prefilledBillingAddress.postalCode,
            city: prev.billingAddress.city || prefilledBillingAddress.city,
            country: prev.billingAddress.country || prefilledBillingAddress.country,
          },
        }));
        setCart(cartData);
        setValidation(cartValidation);
        setMethods(shippingMethods);
        setIsLoggedIn(Boolean(meResult));
        setHasSavedAddress(Boolean(defaultAddress));
        setUseSavedAddress(Boolean(defaultAddress));
      } catch (error) {
        console.error(error);
        if (!active) return;
        setMsg("Nie udało się załadować checkoutu.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCheckoutData();

    return () => {
      active = false;
    };
  }, []);

  const selectedMethod = useMemo(
    () => methods.find((m) => m.code === form.shippingMethodCode) ?? null,
    [methods, form.shippingMethodCode]
  );

  const subtotal = cart?.total ?? 0;
  const shippingAmount = selectedMethod?.price ?? 0;
  const total = subtotal + shippingAmount;

  const isShippingValid = useMemo(() => {
    const a = form.shippingAddress;

    return [
      form.email,
      form.shippingMethodCode,
      a.fullName,
      a.line1,
      a.postalCode,
      a.city,
      a.country,
    ].every((x) => x.trim().length > 0);
  }, [form]);

  const isBillingValid = useMemo(() => {
    if (billingSameAsShipping) return true;

    const a = form.billingAddress;
    return [a.fullName, a.line1, a.postalCode, a.city, a.country].every(
      (x) => x.trim().length > 0
    );
  }, [billingSameAsShipping, form.billingAddress]);

  const isFormValid = useMemo(() => {
    if (isLoggedIn && hasSavedAddress && useSavedAddress) {
      return [form.email, form.shippingMethodCode].every((x) => x.trim().length > 0);
    }

    return isShippingValid && isBillingValid;
  }, [
    isBillingValid,
    isLoggedIn,
    isShippingValid,
    form.email,
    form.shippingMethodCode,
    hasSavedAddress,
    useSavedAddress,
  ]);

  const isCheckoutBlocked =
    !cart ||
    cart.items.length === 0 ||
    !validation?.isValid ||
    !isFormValid;

  const checkoutBlockingReasons = useMemo(() => {
    const reasons = new Set<string>();

    if (!cart || cart.items.length === 0) {
      reasons.add("Koszyk jest pusty.");
    }

    if (!isFormValid) {
      reasons.add("Uzupełnij wymagane dane kontaktowe i adresowe.");
    }

    if (cart && validation && !validation.isValid) {
      for (const item of validation.items) {
        const productName = getProductNameByVariantId(cart, item.productVariantId);

        for (const issue of item.issues ?? []) {
          if (isBlockingIssue(issue)) {
            reasons.add(`${productName}: ${issue.message}`);
          }
        }
      }
    }

    return [...reasons];
  }, [cart, isFormValid, validation]);

  async function handleSubmitOrder() {
    if (isCheckoutBlocked) return;

    setSubmitting(true);
    setMsg(null);

    try {
      const latestValidation = await validateCurrentCart();
      setValidation(latestValidation);

      if (!latestValidation.isValid) {
        setMsg("Koszyk zmienił się (np. brak stanu). Popraw pozycje i spróbuj ponownie.");
        setSubmitting(false);
        return;
      }
if (pendingOrderId) {
  const payment = await startPayment(pendingOrderId, paymentProvider);
  window.location.href = payment.redirectUrl;
  return;
}
      const shippingAddress = form.shippingAddress;
      const billingAddress = billingSameAsShipping
        ? form.shippingAddress
        : form.billingAddress;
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
      setMsg(error instanceof Error ? error.message : "Nie udało się rozpocząć płatności.");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-7xl px-6 py-10">
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">
          Ładowanie checkoutu...
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-4xl font-bold text-zinc-900">Finalizacja zamówienia</h1>
        <p className="mt-2 text-zinc-600">
          Adres, dostawa, płatność i podsumowanie w jednym miejscu.
        </p>
      </Card>

      {msg && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-6">
          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold text-zinc-900">Adres</h2>

            {isLoggedIn && hasSavedAddress && (
              <label className="mb-4 flex items-center gap-3 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={useSavedAddress}
                  onChange={(e) => setUseSavedAddress(e.target.checked)}
                />
                Użyj zapisanego adresu konta
              </label>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="E-mail"
                value={form.email}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    email: e.target.value,
                  }))
                }
              />
              <Input
                placeholder="Telefon"
                disabled={isLoggedIn && hasSavedAddress && useSavedAddress}
                value={form.shippingAddress.phone}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    shippingAddress: {
                      ...p.shippingAddress,
                      phone: e.target.value,
                    },
                  }))
                }
              />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Imię i nazwisko"
                disabled={isLoggedIn && hasSavedAddress && useSavedAddress}
                value={form.shippingAddress.fullName}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    shippingAddress: {
                      ...p.shippingAddress,
                      fullName: e.target.value,
                    },
                  }))
                }
              />
              <Input
                placeholder="Firma (opcjonalnie)"
                disabled={isLoggedIn && hasSavedAddress && useSavedAddress}
                value={form.shippingAddress.company}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    shippingAddress: {
                      ...p.shippingAddress,
                      company: e.target.value,
                    },
                  }))
                }
              />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <Input
                placeholder="Ulica i numer"
                disabled={isLoggedIn && hasSavedAddress && useSavedAddress}
                value={form.shippingAddress.line1}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    shippingAddress: {
                      ...p.shippingAddress,
                      line1: e.target.value,
                    },
                  }))
                }
              />
              <Input
                placeholder="Kod"
                disabled={isLoggedIn && hasSavedAddress && useSavedAddress}
                value={form.shippingAddress.postalCode}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    shippingAddress: {
                      ...p.shippingAddress,
                      postalCode: e.target.value,
                    },
                  }))
                }
              />
              <Input
                placeholder="Miasto"
                disabled={isLoggedIn && hasSavedAddress && useSavedAddress}
                value={form.shippingAddress.city}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    shippingAddress: {
                      ...p.shippingAddress,
                      city: e.target.value,
                    },
                  }))
                }
              />
            </div>

            <label className="mt-4 flex items-center gap-3 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={billingSameAsShipping}
                onChange={(e) => setBillingSameAsShipping(e.target.checked)}
              />
              Adres faktury taki sam jak dostawy
            </label>

            {!billingSameAsShipping && (
              <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <h3 className="mb-3 text-lg font-semibold text-zinc-900">
                  Adres do faktury
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Imię i nazwisko"
                    value={form.billingAddress.fullName}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        billingAddress: {
                          ...p.billingAddress,
                          fullName: e.target.value,
                        },
                      }))
                    }
                  />
                  <Input
                    placeholder="Firma (opcjonalnie)"
                    value={form.billingAddress.company}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        billingAddress: {
                          ...p.billingAddress,
                          company: e.target.value,
                        },
                      }))
                    }
                  />
                  <Input
                    placeholder="Ulica i numer"
                    value={form.billingAddress.line1}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        billingAddress: {
                          ...p.billingAddress,
                          line1: e.target.value,
                        },
                      }))
                    }
                  />
                  <Input
                    placeholder="Kod pocztowy"
                    value={form.billingAddress.postalCode}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        billingAddress: {
                          ...p.billingAddress,
                          postalCode: e.target.value,
                        },
                      }))
                    }
                  />
                  <Input
                    placeholder="Miasto"
                    value={form.billingAddress.city}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        billingAddress: {
                          ...p.billingAddress,
                          city: e.target.value,
                        },
                      }))
                    }
                  />
                  <Input
                    placeholder="Kraj"
                    value={form.billingAddress.country}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        billingAddress: {
                          ...p.billingAddress,
                          country: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {isLoggedIn && !(hasSavedAddress && useSavedAddress) && (
              <label className="mt-4 flex items-center gap-3 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={saveAsDefaultAddress}
                  onChange={(e) => setSaveAsDefaultAddress(e.target.checked)}
                />
                Zapisz ten adres jako domyślny
              </label>
            )}
          </Card>

          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold text-zinc-900">Dostawa</h2>
            <div className="space-y-2">
              {methods.map((method) => (
                <label
                  key={method.code}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 p-4 hover:border-lime-500"
                >
                  <input
                    type="radio"
                    name="shipping"
                    checked={form.shippingMethodCode === method.code}
                    onChange={() =>
                      setForm((p) => ({
                        ...p,
                        shippingMethodCode: method.code,
                      }))
                    }
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-zinc-900">{method.name}</p>
                    <p className="text-sm text-zinc-600">
                      {method.description || method.carrier || "Standardowa dostawa"}
                    </p>
                  </div>
                  <div className="font-semibold text-zinc-900">
                    {formatMoney(method.price)}
                  </div>
                </label>
              ))}
            </div>
          </Card>

          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold text-zinc-900">Płatność</h2>
            <div className="space-y-2">
              {(["Stripe", "PayPal"] as PaymentProvider[]).map((provider) => (
                <label
                  key={provider}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-200 p-4 hover:border-lime-500"
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentProvider === provider}
                    onChange={() => setPaymentProvider(provider)}
                  />
                  <div>
                    <p className="font-semibold text-zinc-900">
                      {provider === "Stripe" ? "Karta / Stripe" : "PayPal"}
                    </p>
                    <p className="text-sm text-zinc-600">
                      {provider === "Stripe"
                        ? "Szybka płatność kartą"
                        : "Płatność kontem PayPal"}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </Card>

          {isCheckoutBlocked && checkoutBlockingReasons.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
              <div className="font-semibold">
                Nie możesz jeszcze przejść do płatności:
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {checkoutBlockingReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:h-fit">
          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h3 className="text-4xl font-bold text-zinc-900">Podsumowanie</h3>

            <div className="mt-4 space-y-3 text-lg text-zinc-700">
              <div className="flex justify-between">
                <span>Produkty</span>
                <span>{formatMoney(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Dostawa</span>
                <span>{formatMoney(shippingAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 text-3xl font-bold text-zinc-900">
                <span>Razem</span>
                <span>{formatMoney(total)}</span>
              </div>
            </div>

            <Button
              className="mt-6 w-full bg-lime-600 text-lg hover:bg-lime-700"
              onClick={handleSubmitOrder}
              disabled={isCheckoutBlocked || submitting}
            >
              {submitting ? "Przetwarzanie..." : "Przejdź do płatności"}
            </Button>

            <Link
              href="/cart"
              className="mt-4 block text-center text-sm text-zinc-500 hover:text-zinc-700"
            >
              ← Wróć do koszyka
            </Link>
          </Card>
        </aside>
      </div>
    </section>
  );
}