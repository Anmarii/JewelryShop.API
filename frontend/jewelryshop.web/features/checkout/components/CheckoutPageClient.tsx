"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCheckout } from "@/features/checkout/hooks/useCheckout";
import type { PaymentProvider } from "@/features/checkout/types.ts";
import { formatMoney } from "@/lib/format/money";

export function CheckoutPageClient() {
  const checkout = useCheckout();

  if (checkout.loading) {
    return (
      <section className="mx-auto w-full max-w-7xl px-6 py-10">
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie checkoutu...</Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-4xl font-bold text-zinc-900">Finalizacja zamówienia</h1>
      </Card>

      {checkout.message && <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">{checkout.message}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-6">
          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold text-zinc-900">Adres</h2>
            {checkout.isLoggedIn && checkout.hasSavedAddress && (
              <label className="mb-4 flex items-center gap-3 text-sm text-zinc-700">
                <input type="checkbox" checked={checkout.useSavedAddress} onChange={(e) => checkout.setUseSavedAddress(e.target.checked)} />
                Użyj zapisanego adresu konta
              </label>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Input placeholder="E-mail" value={checkout.form.email} onChange={(e) => checkout.setEmail(e.target.value)} />
              <Input placeholder="Telefon" disabled={checkout.isLoggedIn && checkout.hasSavedAddress && checkout.useSavedAddress} value={checkout.form.shippingAddress.phone} onChange={(e) => checkout.setShippingField("phone", e.target.value)} />
            </div>
          </Card>

          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold text-zinc-900">Dostawa</h2>
            {checkout.methods.map((method) => (
              <label key={method.code} className="mb-2 flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 p-4 hover:border-lime-500">
                <input type="radio" checked={checkout.form.shippingMethodCode === method.code} onChange={() => checkout.setShippingMethodCode(method.code)} />
                <div className="flex-1">
                  <p className="font-semibold text-zinc-900">{method.name}</p>
                </div>
                <div className="font-semibold text-zinc-900">{formatMoney(method.price)}</div>
              </label>
            ))}
          </Card>

          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold text-zinc-900">Płatność</h2>
            {(["Stripe", "PayPal"] as PaymentProvider[]).map((provider) => (
              <label key={provider} className="mb-2 flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-200 p-4 hover:border-lime-500">
                <input type="radio" checked={checkout.paymentProvider === provider} onChange={() => checkout.setPaymentProvider(provider)} />
                <p className="font-semibold text-zinc-900">{provider}</p>
              </label>
            ))}
          </Card>

          {checkout.isCheckoutBlocked && checkout.checkoutBlockingReasons.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
              <ul className="list-disc space-y-1 pl-5">{checkout.checkoutBlockingReasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:h-fit">
          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <div className="mt-4 space-y-3 text-lg text-zinc-700">
              <div className="flex justify-between"><span>Produkty</span><span>{formatMoney(checkout.subtotal)}</span></div>
              <div className="flex justify-between"><span>Dostawa</span><span>{formatMoney(checkout.selectedShippingPrice)}</span></div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 text-3xl font-bold text-zinc-900"><span>Razem</span><span>{formatMoney(checkout.total)}</span></div>
            </div>
            <Button className="mt-6 w-full bg-lime-600 text-lg hover:bg-lime-700" onClick={checkout.submitOrder} disabled={checkout.isCheckoutBlocked || checkout.submitting}>
              {checkout.submitting ? "Przetwarzanie..." : "Przejdź do płatności"}
            </Button>
            <Link href="/cart" className="mt-4 block text-center text-sm text-zinc-500 hover:text-zinc-700">← Wróć do koszyka</Link>
          </Card>
        </aside>
      </div>
    </section>
  );
}
