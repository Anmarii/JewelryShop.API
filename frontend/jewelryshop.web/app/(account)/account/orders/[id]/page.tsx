import Link from "next/link";

import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

export default function OrderDetailsPage({ params }: { params: { id: string } }) {
  const order = {
    id: params.id,
    number: `JS-2025-${params.id.padStart(4, "0")}`,
    total: 1249,
    status: "W realizacji",
    placedAt: "2025-02-01T12:30:00Z",
  };

  return (
    <section className="space-y-6">
      <Link href="/account/orders" className="text-sm text-slate-400 hover:text-white">
        ← Wróć do zamówień
      </Link>

      <div>
        <h1 className="text-3xl font-semibold text-white">Zamówienie {order.number}</h1>
        <p className="text-sm text-slate-300">Status: {order.status}</p>
      </div>

      <Card>
        <div className="grid gap-4 text-sm text-slate-300 md:grid-cols-2">
          <div>
            <div className="text-xs text-slate-400">Data zamówienia</div>
            <div>{formatDate(order.placedAt)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Suma</div>
            <div className="text-primary">{formatMoney(order.total)}</div>
          </div>
        </div>
      </Card>
    </section>
  );
}