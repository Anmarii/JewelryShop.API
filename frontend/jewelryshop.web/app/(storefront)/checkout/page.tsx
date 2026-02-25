"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

import {
  getCurrentCart,
  validateCurrentCart,
  type Cart,
  type ValidateCartResponse,
} from "@/lib/api/carts";

import { checkoutOrder } from "@/lib/api/orders";
import { createStripeCheckoutSession } from "@/lib/api/payments";
import { formatMoney } from "@/lib/format/money";
import { emitCartUpdated } from "@/lib/cart/events";

type CheckoutForm = {
  fullName: string;
  email: string;
  address: string;
  postalCode: string;
  city: string;
};

const initialForm: CheckoutForm = {
  fullName: "",
  email: "",
  address: "",
  postalCode: "",
  city: "",
};

export default function CheckoutPage() {
  const router = useRouter();

  const [cart, setCart] = useState<Cart | null>(null);
  const [validation, setValidation] = useState<ValidateCartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState<CheckoutForm>(initialForm);

  useEffect(() => {
    let active = true;

    async function loadCheckoutData() {
      try {
        const [cartData, cartValidation] = await Promise.all([
          getCurrentCart(),
          validateCurrentCart(),
        ]);

        if (!active) return;

        setCart(cartData);
        setValidation(cartValidation);
      } catch (e) {
        console.error(e);
        if (!active) return;
        setMsg("Nie udało się załadować danych checkout.");
        setCart(null);
        setValidation(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCheckoutData();

    return () => {
      active = false;
    };
  }, []);

  const isFormValid = useMemo(() => {
    return Object.values(form).every((x) => x.trim().length > 0);
  }, [form]);

  const isCheckoutBlocked =
    !cart || cart.items.length === 0 || !validation?.isValid || !isFormValid;

  async function handleSubmitOrder() {
    if (isCheckoutBlocked || !cart) return;

    setSubmitting(true);
    setMsg(null);

    try {
      // na razie zostawiamy cartId, bo Twój backend checkoutOrder tego wymaga
      const order = await checkoutOrder({ cartId: cart.id });

      const paymentSession = await createStripeCheckoutSession(order.id);

      emitCartUpdated(0);

      if (paymentSession.url) {
        window.location.assign(paymentSession.url);
        return;
      }

      router.push(`/checkout/success?orderId=${order.id}`);
    } catch (error: unknown) {
      console.error(error);
      const message =
        error instanceof Error ? error.message : "Nie udało się złożyć zamówienia.";
      setMsg(message);
    } finally {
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

  if (!cart) {
    return (
      <section className="mx-auto w-full max-w-4xl px-6 py-12">
        <Card className="space-y-4 p-6">
          <p className="text-sm text-slate-300">
            Nie znaleziono koszyka do finalizacji zamówienia.
          </p>
          <Link href="/products" className="text-sm text-primary hover:text-primary/80">
            Przejdź do produktów
          </Link>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold text-white">Finalizacja zamówienia</h1>
        <p className="text-sm text-slate-300">
          Uzupełnij dane kontaktowe i kliknij „Zamów i zapłać”, aby utworzyć zamówienie z koszyka.
        </p>
      </div>

      {msg && (
        <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          {msg}
        </div>
      )}

      {validation && !validation.isValid && (
        <div className="mb-6 rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-sm text-yellow-200">
          Koszyk wymaga poprawek przed złożeniem zamówienia (np. brak produktu lub za duża ilość).
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5 rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
          <div>
            <label className="text-xs text-slate-400">Imię i nazwisko</label>
            <Input
              placeholder="Anna Kowalska"
              className="mt-2"
              value={form.fullName}
              onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Email</label>
            <Input
              placeholder="anna@domain.pl"
              className="mt-2"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Adres dostawy</label>
            <Input
              placeholder="ul. Kwiatowa 12, Warszawa"
              className="mt-2"
              value={form.address}
              onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
            />
          </div>
          <div className="flex gap-3">
            <Input
              placeholder="Kod pocztowy"
              value={form.postalCode}
              onChange={(e) => setForm((prev) => ({ ...prev, postalCode: e.target.value }))}
            />
            <Input
              placeholder="Miasto"
              value={form.city}
              onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
            <h2 className="text-base font-semibold text-white">Podsumowanie zamówienia</h2>
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span>Produkty ({cart.totalQuantity})</span>
                <span>{formatMoney(cart.total)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Dostawa</span>
                <span>0,00 zł</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-base font-semibold text-white">
                <span>Razem</span>
                <span>{formatMoney(cart.total)}</span>
              </div>
            </div>
          </div>

         <Button
  type="button"
  className="w-full shadow-soft"
  disabled={submitting || isCheckoutBlocked}
  onClick={handleSubmitOrder}
>
  {submitting ? "Składam zamówienie..." : "Zamów i zapłać"}
</Button>

          <Link href="/cart" className="text-xs text-slate-400 hover:text-white">
            ← Wróć do koszyka
          </Link>
        </div>
      </div>
    </section>
  );
}