"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getOrderById, type OrderDetailsDto } from "@/lib/api/orders";

export default function AccountOrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id;
  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  
  const [error, setError] = useState<string | null>(null);


  useEffect(() => {
    
    if (!orderId) return;

    getOrderById(orderId)
      .then(setOrder)
      .catch((e) => setError(e instanceof Error ? e.message : "Błąd"));
  }, [orderId]);

  if (error) return <Card className="p-6 text-red-200">{error}</Card>;
  if (!order) return <Card className="p-6 text-slate-300">Ładowanie…</Card>;
  
  const latestShipment = order.shipments[0];

  return (
    <section className="space-y-6">
      
      <Link href="/account/orders" className="text-sm text-slate-400 hover:text-white">← Wróć do zamówień</Link>
      <Card>
        <h2 className="text-xl text-white">Zamówienie {order.orderNumber}</h2>
        <p className="text-sm text-slate-300">Data: {formatDate(order.createdAt)}</p>
        <p className="text-sm text-slate-300">Status płatności: {order.paymentStatus}</p>
        <p className="text-sm text-slate-300">Status realizacji: {order.fulfillmentStatus}</p>
        <p className="text-sm text-slate-300">Metoda dostawy: {order.shippingMethodName}</p>
        <p className="text-sm text-slate-300">Adres dostawy: {order.shippingAddress.line1}, {order.shippingAddress.postalCode} {order.shippingAddress.city}</p>
        {latestShipment?.trackingNumber && <p className="text-sm text-slate-300">Tracking: {latestShipment.trackingNumber}</p>}
        {latestShipment?.trackingUrl && <a className="text-sm text-primary" href={latestShipment.trackingUrl}>Śledź przesyłkę</a>}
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
