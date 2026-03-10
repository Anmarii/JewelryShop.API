"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { cancelOrder,retryOrderPayment, getOrderById, type OrderDetailsDto } from "@/lib/api/orders";

export default function AccountOrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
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

    load(orderId).catch((e) => setError(e instanceof Error ? e.message : "Błąd"));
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


  if (error) return <Card className="p-6 text-red-200">{error}</Card>;
  if (!order) return <Card className="p-6 text-slate-300">Ładowanie…</Card>;
  
  const latestShipment = order.shipments[0];

  return (
    <section className="space-y-6">
      
      <div className="flex items-center justify-between gap-3">
        <Link href="/account/orders" className="text-sm text-slate-400 hover:text-white">← Wróć do zamówień</Link>
        <Button variant="secondary" onClick={() => router.push('/account')}>Panel konta</Button>
      </div>
      <Card>
        <h2 className="text-xl text-white">Zamówienie {order.orderNumber}</h2>
        <p className="text-sm text-slate-300">Data: {formatDate(order.createdAt)}</p>
        <p className="text-sm text-slate-300">Status płatności: {order.paymentStatus}</p>
        <p className="text-sm text-slate-300">Status realizacji: {order.fulfillmentStatus}</p>
        <p className="text-sm text-slate-300">Metoda dostawy: {order.shippingMethodName}</p>
        <p className="text-sm text-slate-300">Adres dostawy: {order.shippingAddress.line1}, {order.shippingAddress.postalCode} {order.shippingAddress.city}</p>
        {latestShipment?.trackingNumber && <p className="text-sm text-slate-300">Tracking: {latestShipment.trackingNumber}</p>}
        {latestShipment?.trackingUrl && <a className="text-sm text-primary" href={latestShipment.trackingUrl}>Śledź przesyłkę</a>}

        <div className="mt-4 flex flex-wrap gap-3">
          {order.canRetryPayment && <Button onClick={onRetryPayment} disabled={busy}>Ponów płatność</Button>}
          {order.canCancel && <Button variant="secondary" onClick={onCancelOrder} disabled={busy}>Anuluj zamówienie</Button>}
          <Button asChild variant="outline"><Link href={`/account/orders/${order.id}/return`}>Rozpocznij zwrot</Link></Button>
        </div>
        <p className="mt-2 text-xs text-slate-400">Po kliknięciu wybierzesz konkretne produkty i ilości do zwrotu.</p>
      </Card>

      <Card>
        
        <h3 className="mb-3 text-base text-white">Produkty</h3>
        {order.items.map((item) => (
          <div key={item.productVariantId} className="mb-2 flex justify-between text-sm text-slate-300">
            <span>{item.productNameSnapshot || item.skuSnapshot} × {item.quantity}</span>
            <span>{formatMoney(item.lineTotalSnapshot)}</span>
          </div>
          
        ))}
        <div className="mt-3 border-t border-slate-800 pt-3 text-sm text-white">Suma: {formatMoney(order.totalAmount)}</div>
      </Card>
    </section>
  );
}