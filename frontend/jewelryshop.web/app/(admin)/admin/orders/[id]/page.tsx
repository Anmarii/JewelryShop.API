"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getOrderById, updateAdminOrderStatus } from "@/features/orders/api";
import type { OrderDetailsDto } from "@/features/orders/types";
export default function AdminOrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id;


  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!orderId) return;

    getOrderById(orderId)
      .then((o) => {
        setOrder(o);
        setTrackingNumber(o.shipments[0]?.trackingNumber || "");
        setCarrier(o.shipments[0]?.carrier || o.shippingCarrier || "");
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  async function runAction(payload: Record<string, string | undefined>) {
    if (!order) return;
    const updated = await updateAdminOrderStatus(order.id, payload);
    setOrder(updated);
  }

  if (loading) return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie…</Card>;
  if (!order) return <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">Nie udało się pobrać zamówienia.</Card>;

  return (
    <section className="space-y-6">
      <Link href="/admin/orders" className="text-sm font-medium text-lime-700 hover:text-lime-800">← Wróć do listy zamówień</Link>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-3xl font-bold text-zinc-900">Zamówienie {order.orderNumber}</h2>
          <div className="mt-3 space-y-1 text-sm text-zinc-700">
            <p>Klient: {order.customerName || order.customerEmail}</p>
            <p>Data: {formatDate(order.createdAt)}</p>
            <p>Status zamówienia: {order.status}</p>
            <p>Status płatności: {order.paymentStatus}</p>
            <p>Status realizacji: {order.fulfillmentStatus}</p>
            <p>Dostawa: {order.shippingMethodName}</p>
          </div>
        </Card>

       <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h3 className="text-2xl font-bold text-zinc-900">Podsumowanie</h3>
          <div className="mt-3 space-y-2 text-zinc-700">
            <div className="flex justify-between"><span>Produkty</span><span>{formatMoney(order.subtotalAmount)}</span></div>
            <div className="flex justify-between"><span>Dostawa</span><span>{formatMoney(order.shippingAmount)}</span></div>
            <div className="flex justify-between border-t border-zinc-200 pt-3 text-xl font-bold text-zinc-900"><span>Razem</span><span>{formatMoney(order.totalAmount)}</span></div>
          </div>
        </Card>
      </div>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="text-xl font-semibold text-zinc-900">Szybkie akcje</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => runAction({ paymentStatus: "Paid", comment: "Manual payment confirmation" })}>Oznacz płatność jako Paid</Button>
          <Button onClick={() => runAction({ orderStatus: "Cancelled", comment: "Cancelled by admin" })}>Anuluj zamówienie</Button>
          <Button onClick={() => runAction({ fulfillmentStatus: "Packed" })}>Oznacz jako Packed</Button>
          <Button onClick={() => runAction({ fulfillmentStatus: "Shipped" })}>Oznacz jako Shipped</Button>
          <Button onClick={() => runAction({fulfillmentStatus: "Delivered"})}>Oznacz jako Delivered</Button>
        </div>

        <div className="mt-4 grid gap-2 md:grid-cols-3">
           <input
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800"
            placeholder="Przewoźnik"
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
          />
          <input
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800"
            placeholder="Numer tracking"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
          />
          <Button onClick={() => runAction({ carrier, trackingNumber })}>Zapisz tracking</Button>
        </div>
      </Card>
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-xl font-semibold text-zinc-900">Pozycje zamówienia</h3>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div key={item.id ?? item.productVariantId} className="grid gap-3 rounded-xl border border-zinc-200 p-3 sm:grid-cols-[72px_1fr_auto] sm:items-start">
              <div className="relative h-[72px] w-[72px] overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                {item.mainImageUrl ? (
                  <Image
                    src={item.mainImageUrl}
                    alt={item.productNameSnapshot || "Produkt"}
                    fill
                    unoptimized
                    sizes="72px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[10px] text-zinc-500">Brak zdjęcia</div>
                )}
              </div>

              <div>
                <p className="font-semibold text-zinc-900">{item.productNameSnapshot || item.skuSnapshot}</p>
                <p className="text-xs text-zinc-500">{item.variantAttributesSnapshot}</p>
                <p className="text-xs text-zinc-500">SKU: {item.skuSnapshot}</p>
              </div>

              <div className="text-right text-sm text-zinc-700">
                <p>Ilość: {item.quantity}</p>
                <p>{formatMoney(item.unitPriceSnapshot)} / szt.</p>
                <p className="font-semibold text-zinc-900">{formatMoney(item.lineTotalSnapshot)}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}