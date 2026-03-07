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
import { getAuthMe } from "@/lib/api/auth";

type CheckoutForm = {
  fullName: string;
  email: string;
  company: string;
  phone: string;
  line1: string;
  postalCode: string;
  city: string;
  country: string;
  shippingMethodCode: string;
};

const initialForm: CheckoutForm = {
  fullName: "",
  email: "",
  company: "",
  phone: "",
  line1: "",
  postalCode: "",
  city: "",
  country: "PL",
  shippingMethodCode: "",
};

export default function CheckoutPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [methods, setMethods] = useState<ShippingMethodDto[]>([]);
  const [validation, setValidation] = useState<ValidateCartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState<CheckoutForm>(initialForm);

  useEffect(() => {
    let active = true;

    async function loadCheckoutData() {
      try {
        const [cartData, cartValidation, shippingMethods, meResult] = await Promise.all([
          getCurrentCart(),
          validateCurrentCart(),
          getShippingMethods(),
          getAuthMe().catch(()=>null),
        ]);

        if (!active) return;

        setCart(cartData);
        setValidation(cartValidation);
        setMethods(shippingMethods);
        setForm((prev) => ({
          ...prev,
          shippingMethodCode: prev.shippingMethodCode || shippingMethods[0]?.code || "",
           fullName: prev.fullName || meResult?.displayName || "",
           email: prev.email || meResult?.email || "",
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

  const isFormValid = useMemo(() => {
    return [form.fullName, form.email, form.line1, form.postalCode, form.city, form.country, form.shippingMethodCode]
      .every((x) => x.trim().length > 0);
  }, [form]);

  const isCheckoutBlocked = !cart || cart.items.length === 0 || !validation?.isValid || !isFormValid;

  async function handleSubmitOrder() {
    if (isCheckoutBlocked) return;

    setSubmitting(true);
    setMsg(null);

    try {
      const order = await checkoutOrder({
        cartId: cart?.id && cart.id == "00000000-0000-0000-0000-000000000000" ? cart.id : undefined,
        customerEmail: form.email.trim().toLowerCase(),
        customerName: form.fullName.trim() || null,
        shippingMethodCode: form.shippingMethodCode,
        billingAddress: {
          fullName: form.fullName,
          company: form.company || null,
          line1: form.line1,
          postalCode: form.postalCode,
          city: form.city,
          country: form.country,
          phone: form.phone || null,
        },
        shippingAddress: {
          fullName: form.fullName,
          company: form.company || null,
          line1: form.line1,
          postalCode: form.postalCode,
          city: form.city,
          country: form.country,
          phone: form.phone || null,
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
        <Card className="space-y-4 p-6">
          <Input placeholder="Imię i nazwisko" value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} />
          <Input placeholder="E-mail" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          <Input placeholder="Firma (opcjonalnie)" value={form.company} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))} />
          <Input placeholder="Telefon (opcjonalnie)" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
          <Input placeholder="Ulica i numer" value={form.line1} onChange={(e) => setForm((p) => ({ ...p, line1: e.target.value }))} />
          <Input placeholder="Kod pocztowy" value={form.postalCode} onChange={(e) => setForm((p) => ({ ...p, postalCode: e.target.value }))} />
          <Input placeholder="Miasto" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />

          <select className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200" value={form.shippingMethodCode} onChange={(e) => setForm((p) => ({ ...p, shippingMethodCode: e.target.value }))}>
            {methods.map((method) => (
              <option key={method.code} value={method.code}>{method.name} ({formatMoney(method.price)})</option>
            ))}
          </select>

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