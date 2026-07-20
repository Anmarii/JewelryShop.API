"use client";

import Link from "next/link";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCheckout } from "@/features/checkout/hooks/useCheckout";
import type { PaymentProvider } from "@/features/checkout/types.ts";
import { formatMoney } from "@/lib/format/money";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function CheckoutPageClient() {
  const { t} = useI18n();
  const checkout = useCheckout();
  const shippingFieldsDisabled = checkout.isLoggedIn && checkout.hasSavedAddress && checkout.useSavedAddress;

  if (checkout.loading) {
    return (
      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        <Card className="rounded-3xl border border-border bg-card p-6 text-muted-foreground shadow-card">{t.checkout.loading}</Card>
      </section>
    );
  }

  return (
   <section className="mx-auto w-full max-w-6xl space-y-8 px-6 py-12">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-amazon-hero shadow-soft">
        <div className="pointer-events-none absolute inset-0 bg-leaf-pattern bg-repeat opacity-50 [background-size:240px_240px]" />
        <div className="pointer-events-none absolute inset-0 bg-rain-sheen opacity-35 animate-rain-drift" />
        <div className="relative p-6 sm:p-7">
          <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">{t.checkout.title}</h1>
        </div>
      </div>

      {checkout.message && <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">{checkout.message}</div>}

     <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-60" />
        <div className="relative p-6 sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-6">
              <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-3xl font-bold text-zinc-900">{t.checkout.customer}</h2>
                {!checkout.isLoggedIn && (
                  <p className="mb-4 text-sm text-zinc-600">
                    {t.checkout.guest}
                  </p>
                )}
            {checkout.isLoggedIn && checkout.hasSavedAddress && (
              <label className="mb-4 flex items-center gap-3 text-sm text-zinc-700">
                <input type="checkbox" checked={checkout.useSavedAddress} onChange={(e) => checkout.setUseSavedAddress(e.target.checked)} />
                {t.checkout.saved}
              </label>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Input placeholder="E-mail" value={checkout.form.email} onChange={(e) => checkout.setEmail(e.target.value)} />
              <Input placeholder={t.checkout.phone} disabled={shippingFieldsDisabled} value={checkout.form.shippingAddress.phone} onChange={(e) => checkout.setShippingField("phone", e.target.value)} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input placeholder={t.checkout.fullName} disabled={shippingFieldsDisabled} value={checkout.form.shippingAddress.fullName} onChange={(e) => checkout.setShippingField("fullName", e.target.value)} />
              <Input placeholder={t.checkout.company} disabled={shippingFieldsDisabled} value={checkout.form.shippingAddress.company} onChange={(e) => checkout.setShippingField("company", e.target.value)} />
              <Input className="sm:col-span-2" placeholder={t.checkout.address}} disabled={shippingFieldsDisabled} value={checkout.form.shippingAddress.line1} onChange={(e) => checkout.setShippingField("line1", e.target.value)} />
              <Input placeholder={t.checkout.postal} disabled={shippingFieldsDisabled} value={checkout.form.shippingAddress.postalCode} onChange={(e) => checkout.setShippingField("postalCode", e.target.value)} />
              <Input placeholder={t.checkout.city} disabled={shippingFieldsDisabled} value={checkout.form.shippingAddress.city} onChange={(e) => checkout.setShippingField("city", e.target.value)} />
              <Input placeholder={t.checkout.country} disabled={shippingFieldsDisabled} value={checkout.form.shippingAddress.country} onChange={(e) => checkout.setShippingField("country", e.target.value)} />
            </div>
          </Card>

          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold text-zinc-900">{t.checkout.shipping}</h2>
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
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-3xl font-bold text-zinc-900">{t.checkout.billing}</h2>
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input type="checkbox" checked={checkout.billingSameAsShipping} onChange={(e) => checkout.setBillingSameAsShipping(e.target.checked)} />
                {t.checkout.sameAsShipping}
              </label>
            </div>

            {!checkout.billingSameAsShipping && (
              <div className="grid gap-3 sm:grid-cols-2">
                 <Input placeholder={t.checkout.fullName} value={checkout.form.billingAddress.fullName} onChange={(e) => checkout.setBillingField("fullName", e.target.value)} />
                <Input placeholder={t.checkout.company} value={checkout.form.billingAddress.company} onChange={(e) => checkout.setBillingField("company", e.target.value)} />
                <Input placeholder={t.checkout.phone} value={checkout.form.billingAddress.phone} onChange={(e) => checkout.setBillingField("phone", e.target.value)} />
                <Input className="sm:col-span-2" placeholder={t.checkout.address} value={checkout.form.billingAddress.line1} onChange={(e) => checkout.setBillingField("line1", e.target.value)} />
                <Input placeholder={t.checkout.postal} value={checkout.form.billingAddress.postalCode} onChange={(e) => checkout.setBillingField("postalCode", e.target.value)} />
                <Input placeholder={t.checkout.city} value={checkout.form.billingAddress.city} onChange={(e) => checkout.setBillingField("city", e.target.value)} />
                <Input placeholder={t.checkout.country} value={checkout.form.billingAddress.country} onChange={(e) => checkout.setBillingField("country", e.target.value)} />
              </div>
            )}
          </Card>

          <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold text-zinc-900">{t.checkout.payment}</h2>
            {(["Stripe", "PayPal"] as PaymentProvider[]).map((provider) => (
              <label key={provider} className="mb-2 flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-200 p-4 hover:border-lime-500">
                <input type="radio" checked={checkout.paymentProvider === provider} onChange={() => checkout.setPaymentProvider(provider)} />
                <p className="font-semibold text-zinc-900">{provider}</p>
              </label>
            ))}
          </Card>

          {checkout.isLoggedIn && !checkout.useSavedAddress && (
            <label className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700 shadow-sm">
              <input type="checkbox" checked={checkout.saveAsDefaultAddress} onChange={(e) => checkout.setSaveAsDefaultAddress(e.target.checked)} />
              {t.checkout.saveDefault}
            </label>
          )}
          {checkout.isCheckoutBlocked && checkout.checkoutBlockingReasons.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
              <ul className="list-disc space-y-1 pl-5">{checkout.checkoutBlockingReasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
            </div>
          )}
        </div>
             <aside className="space-y-4 lg:sticky lg:top-20 lg:h-fit">
              {checkout.cart && checkout.cart.items.length > 0 && (
                <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-zinc-900">{t.checkout.ypurProducts}</h3>
                  <div className="mt-4 space-y-3">
                    {checkout.cart.items.map((item) => {
                      const lineTotal = item.lineTotal ?? item.lineTotalSnapshot ?? 0;
                      const productName = item.productName ?? t.common.product;
                      const href = item.productSlug ? `/products/${item.productSlug}` : "/products";

                      return (
                        <div key={item.productVariantId} className="flex items-center gap-3 rounded-xl border border-zinc-200 p-3">
                          <div className="relative h-14 w-14 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                            {item.mainImageUrl ? (
                              <Image
                                src={item.mainImageUrl}
                                alt={productName}
                                fill
                                unoptimized
                                sizes="56px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-500">
                                {t.common.noImage}
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <Link href={href} className="line-clamp-1 text-sm font-medium text-zinc-900 hover:underline">
                              {productName}
                            </Link>
                            <p className="text-xs text-zinc-500">{t.common.quantity} {item.quantity ?? 1}</p>
                          </div>

                          <div className="text-right text-sm font-semibold text-zinc-900">
                            {formatMoney(lineTotal)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <div className="mt-4 space-y-3 text-lg text-zinc-700">
                  <div className="flex justify-between"><span>{t.checkout.products}</span><span>{formatMoney(checkout.subtotal)}</span></div>
                  <div className="flex justify-between"><span>{t.checkout.shipping}</span><span>{formatMoney(checkout.selectedShippingPrice)}</span></div>
                  <div className="flex justify-between border-t border-zinc-200 pt-3 text-3xl font-bold text-zinc-900"><span>{t.checkout.total}</span><span>{formatMoney(checkout.total)}</span></div>
                </div>
                <Button className="mt-6 w-full bg-lime-600 text-lg hover:bg-lime-700" onClick={checkout.submitOrder} disabled={checkout.isCheckoutBlocked || checkout.submitting}>
                  {checkout.submitting ? t.checkout.processing : t.checkout.pay}
                </Button>
                <div className="mt-4 grid gap-2">
                  <Link href="/cart" className="block text-center text-sm text-zinc-500 hover:text-zinc-700">{t.checkout.backCart}</Link>
                  <Link href="/products" className="block text-center text-sm text-zinc-500 hover:text-zinc-700">{t.checkout.backSopping}</Link>
                </div>
              </Card>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
