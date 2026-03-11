"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { cancelOrder, getOrderById, retryOrderPayment, type OrderDetailsDto } from "@/lib/api/orders";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function resolveImageUrl(url?: string | null) {
  if (!url) return "/file.svg";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (!API_BASE) return url;
  return `${API_BASE.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
}

export default function AccountOrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id;

  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load(id: string) {
    const data = await getOrderById(id);
    setOrder(data);
  }

  useEffect(() => {
    if (!orderId) return;
    load(orderId).catch((e) => setError(e instanceof Error ? e.message : "Błąd pobierania zamówienia."));
  }, [orderId]);

  async function onRetryPayment() {
    if (!orderId) return;
    setBusy(true);
    setError(null);
    try {
      const payment = await retryOrderPayment(orderId, "Stripe");
      window.location.href = payment.redirectUrl;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się ponowić płatności.");
      setBusy(false);
    }
  }

  async function onCancelOrder() {
    if (!orderId) return;
    setBusy(true);
    setError(null);
    try {
      await cancelOrder(orderId);
      await load(orderId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się anulować zamówienia.");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</Card>;
  if (!order) return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie…</Card>;

  const latestShipment = order.shipments[0];

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/account/orders" className="text-sm font-medium text-lime-700 hover:text-lime-800">← Wróć do zamówień</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-3xl font-bold text-zinc-900">Zamówienie {order.orderNumber}</h2>
          <div className="mt-3 space-y-1 text-sm text-zinc-700">
            <p>Data: {formatDate(order.createdAt)}</p>
            <p>Status płatności: {order.paymentStatus}</p>
            <p>Status realizacji: {order.fulfillmentStatus}</p>
            <p>Metoda dostawy: {order.shippingMethodName}</p>
            <p>Adres: {order.shippingAddress.line1}, {order.shippingAddress.postalCode} {order.shippingAddress.city}</p>
            {latestShipment?.trackingNumber && <p>Tracking: {latestShipment.trackingNumber}</p>}
            {latestShipment?.trackingUrl && <a className="text-lime-700 hover:text-lime-800" href={latestShipment.trackingUrl}>Śledź przesyłkę</a>}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            {order.canRetryPayment && <Button onClick={onRetryPayment} disabled={busy}>Ponów płatność</Button>}
            {order.canCancel && <Button variant="secondary" onClick={onCancelOrder} disabled={busy}>Anuluj</Button>}
            <Button asChild variant="outline"><Link href={`/account/orders/${order.id}/return`}>Zgłoś zwrot</Link></Button>
          </div>
        </Card>

        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h3 className="text-3xl font-bold text-zinc-900">Podsumowanie</h3>
          <div className="mt-4 space-y-2 text-zinc-700">
            <div className="flex justify-between"><span>Produkty</span><span>{formatMoney(order.subtotalAmount)}</span></div>
            <div className="flex justify-between"><span>Dostawa</span><span>{formatMoney(order.shippingAmount)}</span></div>
            <div className="flex justify-between border-t border-zinc-200 pt-3 text-2xl font-bold text-zinc-900"><span>Razem</span><span>{formatMoney(order.totalAmount)}</span></div>
          </div>
        </Card>
      </div>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-3xl font-bold text-zinc-900">Produkty</h3>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div key={item.id ?? item.productVariantId} className="grid gap-4 rounded-xl border border-zinc-200 p-4 sm:grid-cols-[96px_1fr_auto] sm:items-start">
              <div className="h-24 w-24 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                {item.mainImageUrl ? (
                  <img src={resolveImageUrl(item.mainImageUrl)} alt={item.productNameSnapshot || "Produkt"} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-zinc-500">Brak zdjęcia</div>
                )}
              </div>

              <div>
                <p className="font-semibold text-zinc-900">{item.productNameSnapshot || item.skuSnapshot}</p>
                <p className="text-sm text-zinc-500">{item.variantAttributesSnapshot}</p>
                <p className="text-sm text-zinc-500">SKU: {item.skuSnapshot}</p>
              </div>

              <div className="text-right text-sm text-zinc-700">
                <p>Ilość: {item.quantity}</p>
                <p>{formatMoney(item.unitPriceSnapshot)} / szt.</p>
                <p className="text-lg font-bold text-zinc-900">{formatMoney(item.lineTotalSnapshot)}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}