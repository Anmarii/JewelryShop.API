"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

import {
  getCurrentCart,
  validateCurrentCart,
  type Cart,
  type ValidateCartResponse,
} from "@/lib/api/carts";

import { checkoutOrder, getShippingMethods, type ShippingMethodDto } from "@/lib/api/orders";
import { formatMoney } from "@/lib/format/money";
import { startPayment } from "@/lib/api/payments";
import { getMeProfile } from "@/lib/api/me";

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
  const [form, setForm] = useState<CheckoutForm>(initialForm);

  useEffect(() => {
    let active = true;

    async function loadCheckoutData() {
      try {
        const [cartData, cartValidation, shippingMethods, meResult] = await Promise.all([
          getCurrentCart(),
          validateCurrentCart(),
          getShippingMethods(),
          getMeProfile().catch(() => null),
        ]);

        if (!active) return;

        const defaultAddress = meResult?.defaultAddress;
        const prefilledAddress: AddressForm = {
          fullName: defaultAddress?.fullName || meResult?.displayName || "",
          company: defaultAddress?.company || "",
          phone: defaultAddress?.phone || meResult?.phoneNumber || "",
          line1: defaultAddress?.line1 || "",
          postalCode: defaultAddress?.postalCode || "",
          city: defaultAddress?.city || "",
          country: defaultAddress?.country || "PL",
        };

        setCart(cartData);
        setValidation(cartValidation);
        setMethods(shippingMethods);
        setIsLoggedIn(Boolean(meResult));
        setHasSavedAddress(Boolean(defaultAddress));
        setUseSavedAddress(Boolean(defaultAddress));
        setForm((prev) => ({
          ...prev,
          shippingMethodCode: prev.shippingMethodCode || shippingMethods[0]?.code || "",
          email: prev.email || meResult?.email || "",
          shippingAddress: {
            fullName: prev.shippingAddress.fullName || prefilledAddress.fullName,
            company: prev.shippingAddress.company || prefilledAddress.company,
            phone: prev.shippingAddress.phone || prefilledAddress.phone,
            line1: prev.shippingAddress.line1 || prefilledAddress.line1,
            postalCode: prev.shippingAddress.postalCode || prefilledAddress.postalCode,
            city: prev.shippingAddress.city || prefilledAddress.city,
            country: prev.shippingAddress.country || prefilledAddress.country,
          },
          billingAddress: {
            fullName: prev.billingAddress.fullName || prefilledAddress.fullName,
            company: prev.billingAddress.company || prefilledAddress.company,
            phone: prev.billingAddress.phone || prefilledAddress.phone,
            line1: prev.billingAddress.line1 || prefilledAddress.line1,
            postalCode: prev.billingAddress.postalCode || prefilledAddress.postalCode,
            city: prev.billingAddress.city || prefilledAddress.city,
            country: prev.billingAddress.country || prefilledAddress.country,
          },
        }));
      } catch (e) {
        console.error(e);
        if (!active) return;
        setMsg("Nie udało się załadować danych checkout.");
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
    [methods, form.shippingMethodCode],
  );

  const subtotal = cart?.total ?? 0;
  const shippingAmount = selectedMethod?.price ?? 0;
  const total = subtotal + shippingAmount;

  const isShippingValid = useMemo(() => {
    const a = form.shippingAddress;
    return [form.email, form.shippingMethodCode, a.fullName, a.line1, a.postalCode, a.city, a.country]
      .every((x) => x.trim().length > 0);
  }, [form]);

  const isBillingValid = useMemo(() => {
    if (billingSameAsShipping) return true;
    const a = form.billingAddress;
    return [a.fullName, a.line1, a.postalCode, a.city, a.country].every((x) => x.trim().length > 0);
  }, [billingSameAsShipping, form.billingAddress]);

  const isFormValid = useMemo(() => {
    if (isLoggedIn && hasSavedAddress && useSavedAddress) {
      return [form.email, form.shippingMethodCode].every((x) => x.trim().length > 0);
    }

    return isShippingValid && isBillingValid;
  }, [isBillingValid, isLoggedIn, isShippingValid, form.email, form.shippingMethodCode, hasSavedAddress, useSavedAddress]);

  const isCheckoutBlocked = !cart || cart.items.length === 0 || !validation?.isValid || !isFormValid;

  async function handleSubmitOrder() {
    if (isCheckoutBlocked) return;

    setSubmitting(true);
    setMsg(null);

    try {
      const shippingAddress = form.shippingAddress;
      const billingAddress = billingSameAsShipping ? form.shippingAddress : form.billingAddress;
      const shouldUseSaved = isLoggedIn && hasSavedAddress && useSavedAddress;

      const order = await checkoutOrder({
        cartId: cart?.id && cart.id == "00000000-0000-0000-0000-000000000000" ? cart.id : undefined,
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

      const payment = await startPayment(order.id, "Stripe");
      window.location.href = payment.redirectUrl;
    } catch (error: unknown) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Nie udało się rozpocząć płatności.";
      setMsg(message);
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-4xl px-6 py-12">
        <Card className="p-6 text-sm text-slate-300">Ładowanie checkout...</Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold text-white">Finalizacja zamówienia</h1>
      </div>

      {msg && <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{msg}</div>}

      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-5 p-6">
          {isLoggedIn && hasSavedAddress && (
            <label className="flex items-center gap-3 text-sm text-slate-200">
              <input type="checkbox" checked={useSavedAddress} onChange={(e) => setUseSavedAddress(e.target.checked)} />
              Użyj zapisanych danych adresowych
            </label>
          )}

          <Input placeholder="E-mail" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />

          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Adres dostawy</h2>
          <Input placeholder="Imię i nazwisko" disabled={isLoggedIn && hasSavedAddress && useSavedAddress} value={form.shippingAddress.fullName} onChange={(e) => setForm((p) => ({ ...p, shippingAddress: { ...p.shippingAddress, fullName: e.target.value } }))} />
          <Input placeholder="Firma (opcjonalnie)" disabled={isLoggedIn && hasSavedAddress && useSavedAddress} value={form.shippingAddress.company} onChange={(e) => setForm((p) => ({ ...p, shippingAddress: { ...p.shippingAddress, company: e.target.value } }))} />
          <Input placeholder="Telefon (opcjonalnie)" disabled={isLoggedIn && hasSavedAddress && useSavedAddress} value={form.shippingAddress.phone} onChange={(e) => setForm((p) => ({ ...p, shippingAddress: { ...p.shippingAddress, phone: e.target.value } }))} />
          <Input placeholder="Ulica i numer" disabled={isLoggedIn && hasSavedAddress && useSavedAddress} value={form.shippingAddress.line1} onChange={(e) => setForm((p) => ({ ...p, shippingAddress: { ...p.shippingAddress, line1: e.target.value } }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input placeholder="Kod pocztowy" disabled={isLoggedIn && hasSavedAddress && useSavedAddress} value={form.shippingAddress.postalCode} onChange={(e) => setForm((p) => ({ ...p, shippingAddress: { ...p.shippingAddress, postalCode: e.target.value } }))} />
            <Input placeholder="Miasto" disabled={isLoggedIn && hasSavedAddress && useSavedAddress} value={form.shippingAddress.city} onChange={(e) => setForm((p) => ({ ...p, shippingAddress: { ...p.shippingAddress, city: e.target.value } }))} />
          </div>

          <label className="flex items-center gap-3 text-sm text-slate-200">
            <input type="checkbox" checked={billingSameAsShipping} onChange={(e) => setBillingSameAsShipping(e.target.checked)} />
            Dane do faktury takie same jak adres dostawy
          </label>

          {!billingSameAsShipping && (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Adres do faktury</h2>
              <Input placeholder="Imię i nazwisko" value={form.billingAddress.fullName} onChange={(e) => setForm((p) => ({ ...p, billingAddress: { ...p.billingAddress, fullName: e.target.value } }))} />
              <Input placeholder="Firma (opcjonalnie)" value={form.billingAddress.company} onChange={(e) => setForm((p) => ({ ...p, billingAddress: { ...p.billingAddress, company: e.target.value } }))} />
              <Input placeholder="Telefon (opcjonalnie)" value={form.billingAddress.phone} onChange={(e) => setForm((p) => ({ ...p, billingAddress: { ...p.billingAddress, phone: e.target.value } }))} />
              <Input placeholder="Ulica i numer" value={form.billingAddress.line1} onChange={(e) => setForm((p) => ({ ...p, billingAddress: { ...p.billingAddress, line1: e.target.value } }))} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input placeholder="Kod pocztowy" value={form.billingAddress.postalCode} onChange={(e) => setForm((p) => ({ ...p, billingAddress: { ...p.billingAddress, postalCode: e.target.value } }))} />
                <Input placeholder="Miasto" value={form.billingAddress.city} onChange={(e) => setForm((p) => ({ ...p, billingAddress: { ...p.billingAddress, city: e.target.value } }))} />
              </div>
            </div>
          )}

          <select className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200" value={form.shippingMethodCode} onChange={(e) => setForm((p) => ({ ...p, shippingMethodCode: e.target.value }))}>
            {methods.map((method) => (
              <option key={method.code} value={method.code}>{method.name} ({formatMoney(method.price)})</option>
            ))}
          </select>

          {isLoggedIn && !(hasSavedAddress && useSavedAddress) && (
            <label className="flex items-center gap-3 text-sm text-slate-200">
              <input type="checkbox" checked={saveAsDefaultAddress} onChange={(e) => setSaveAsDefaultAddress(e.target.checked)} />
              Zapisz adres dostawy jako domyślny
            </label>
          )}

          <Button onClick={handleSubmitOrder} disabled={isCheckoutBlocked || submitting}>
            {submitting ? "Przetwarzanie..." : "Zamów i zapłać"}
          </Button>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Podsumowanie</h2>
          <div className="space-y-2 text-sm text-slate-300">
            <div className="flex justify-between"><span>Wartość produktów</span><span>{formatMoney(subtotal)}</span></div>
            <div className="flex justify-between"><span>Dostawa</span><span>{formatMoney(shippingAmount)}</span></div>
            <div className="flex justify-between border-t border-slate-800 pt-2 text-white"><span>Razem</span><span>{formatMoney(total)}</span></div>
          </div>
          <Link href="/cart" className="mt-6 inline-block text-sm text-slate-400 hover:text-white">Wróć do koszyka</Link>
        </Card>
      </div>
    </section>
  );
}