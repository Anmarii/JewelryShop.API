"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getOrderById, updateAdminOrderStatus, type OrderDetailsDto } from "@/lib/api/orders";

type Props = { params: { id: string } };

export default function AdminOrderDetailsPage({ params }: Props) {
  const [order, setOrder] = useState<OrderDetailsDto | null>(null);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("");

  useEffect(() => {
    getOrderById(params.id).then((o) => {
      setOrder(o);
      setTrackingNumber(o.shipments[0]?.trackingNumber || "");
      setCarrier(o.shipments[0]?.carrier || o.shippingCarrier || "");
    });
  }, [params.id]);

  async function runAction(payload: Record<string, string | undefined>) {
    if (!order) return;
    const updated = await updateAdminOrderStatus(order.id, payload);
    setOrder(updated);
  }

  if (!order) return <Card className="p-6 text-slate-300">Ładowanie…</Card>;

  return (
    <section className="space-y-6">
      <Link href="/admin/orders" className="text-sm text-slate-400 hover:text-white">← Wróć do listy zamówień</Link>
      <Card>
        <h2 className="text-2xl text-white">Zamówienie {order.orderNumber}</h2>
        <p className="text-sm text-slate-300">Klient: {order.customerName || order.customerEmail}</p>
        <p className="text-sm text-slate-300">Data: {formatDate(order.createdAt)}</p>
        <p className="text-sm text-slate-300">Kwota: {formatMoney(order.totalAmount)}</p>
        <p className="text-sm text-slate-300">Payment: {order.paymentStatus}</p>
        <p className="text-sm text-slate-300">Fulfillment: {order.fulfillmentStatus}</p>
      </Card>

      <Card>
        <h3 className="text-base text-white">Akcje</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => runAction({ paymentStatus: "Paid", comment: "Manual payment confirmation" })}>Oznacz jako opłacone</Button>
          <Button onClick={() => runAction({ orderStatus: "Cancelled", comment: "Cancelled by admin" })}>Anuluj</Button>
          <Button onClick={() => runAction({ fulfillmentStatus: "Packed" })}>Oznacz jako pakowane</Button>
          <Button onClick={() => runAction({ fulfillmentStatus: "Shipped" })}>Oznacz jako wysłane</Button>
        </div>

        <div className="mt-4 grid gap-2 md:grid-cols-3">
          <input className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm" placeholder="Przewoźnik" value={carrier} onChange={(e) => setCarrier(e.target.value)} />
          <input className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm" placeholder="Tracking number" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} />
          <Button onClick={() => runAction({ carrier, trackingNumber })}>Zapisz tracking</Button>
        </div>
      </Card>
    </section>
  );
}