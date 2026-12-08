"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { cancelOrder, getOrderById,restoreCartFromOrder, retryOrderPayment } from "@/features/orders/api";
import type { OrderDetailsDto } from "@/features/orders/types";
import { ApiError } from "@/lib/api/client";

const MEDIA_BASE = process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "";

function resolveImageUrl(url?: string | null) {
  if (!url) return "/file.svg";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (!MEDIA_BASE) return url;
  return `${MEDIA_BASE.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
}

export default function AccountOrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id;
  const router = useRouter();

  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load(id: string) {
    const data = await getOrderById(id);
    setOrder(data);
    setLoadError(null);
  }

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    getOrderById(orderId).then(
      (data) => {
        if (!active) return;
        setOrder(data);
        setLoadError(null);
      },
      (error: unknown) => {
        if (!active) return;
        setLoadError(error instanceof Error ? error.message : "Błąd pobierania zamówienia.");
      },
    );
    return () => { active = false; };
  }, [orderId]);


  function getReturnValidationMessage() {
    if (!order) return "Nie można zgłosić zwrotu dla tego zamówienia.";

    if (order.paymentStatus !== "Paid" && order.paymentStatus !== "PartiallyRefunded") {
      return "Nie można zgłosić zwrotu dla zamówienia bez zrealizowanej płatności.";
    }
    if (order.fulfillmentStatus !== "Delivered") {
      return "Zwrot można zgłosić dopiero po dostarczeniu zamówienia.";
    }
    if (!order.paidAt) {
      return "Nie można zgłosić zwrotu, ponieważ płatność nie została jeszcze zaksięgowana.";
    }
const deliveredAt = order.shipments.find((s) => s.deliveredAt)?.deliveredAt;
    if (!deliveredAt) {
      return "Zwrot można zgłosić dopiero po potwierdzeniu dostarczenia przesyłki.";
    }
    const deliveredDate = new Date(deliveredAt);
    if (Number.isNaN(deliveredDate.getTime())) {
      return "Nie można zgłosić zwrotu dla tego zamówienia.";
    }

    const returnWindowEndsAt = new Date(deliveredAt);
    returnWindowEndsAt.setDate(returnWindowEndsAt.getDate() + 30);

    if (new Date() > returnWindowEndsAt) {
      return "Termin zwrotu minął. Zwrot można zgłosić do 30 dni od dostarczenia zamówienia.";
    }

    return null;
  }

  function onStartReturn() {
    const validationMessage = getReturnValidationMessage();
    if (validationMessage) {
      setActionError(validationMessage);
      return;
    }

    if (!order) return;
    setActionError(null);
    router.push(`/account/orders/${order.id}/return`);
  }
  async function onRetryPayment() {
    if (!orderId) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const payment = await retryOrderPayment(orderId, "Stripe");
      window.location.assign(payment.redirectUrl);
    } catch (e: unknown) {
      if (e instanceof ApiError && e.status === 409) {
        setActionError(e.message || "Nie można ponowić płatności, ponieważ część produktów jest niedostępna.");
      } else {
        setActionError(e instanceof Error ? e.message : "Nie udało się ponowić płatności.");
      }
      setBusy(false);
    }
  }

  async function onCancelOrder() {
    if (!orderId) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await cancelOrder(orderId);
      await load(orderId);
      setActionSuccess("Zamówienie zostało anulowane.");
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Nie udało się anulować zamówienia.");
    } finally {
      setBusy(false);
    }
  }

  async function onRestoreCart(){
    if(!orderId) return;
setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await restoreCartFromOrder(orderId);
      router.push("/cart");
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Nie udało się przywrócić koszyka z tego zamówienia.");
      setBusy(false);
    }
  }
  
  if (loadError) return <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{loadError}</Card>;
  if (!order) return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie…</Card>;

  const latestShipment = order.shipments[0];
  const isPaidForReturn = order.fulfillmentStatus === "Delivered";
  const isCancelledOrder = order.status === "Cancelled" || order.fulfillmentStatus === "Cancelled";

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

          <div className="mt-4 space-y-3">
            {actionError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>
            )}
            <div className="flex flex-wrap gap-3">
              {order.canRetryPayment && <Button onClick={onRetryPayment} disabled={busy}>Ponów płatność</Button>}
               {order.canRetryPayment && <Button variant="outline" onClick={onRestoreCart} disabled={busy}>Wróć do koszyka tego zamówienia</Button>}
              {order.canCancel && <Button variant="secondary" onClick={onCancelOrder} disabled={busy}>Anuluj</Button>}
              {isPaidForReturn && <Button variant="outline" onClick={onStartReturn} disabled={busy}>Zgłoś zwrot</Button>}
            </div>
          </div>
        </Card>

        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h3 className="text-3xl font-bold text-zinc-900">Podsumowanie</h3>
          {(actionSuccess || isCancelledOrder) && (
            <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {actionSuccess || "Zamówienie zostało anulowane."}
            </p>
          )}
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
              <div className="relative h-24 w-24 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                {item.mainImageUrl ? (
                  <Image
                    src={resolveImageUrl(item.mainImageUrl)}
                    alt={item.productNameSnapshot || "Produkt"}
                    fill
                    unoptimized
                    sizes="96px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-zinc-500">Brak zdjęcia</div>
                )}
              </div>

              <div>
                {item.productSlug ? (
                  <Link href={`/products/${item.productSlug}`} className="font-semibold text-zinc-900 underline-offset-2 hover:underline">
                    {item.productNameSnapshot || item.skuSnapshot}
                  </Link>
                ) : (
                  <p className="font-semibold text-zinc-900">{item.productNameSnapshot || item.skuSnapshot}</p>
                )}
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