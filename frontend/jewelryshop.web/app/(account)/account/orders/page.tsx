import Link from "next/link";

import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

const orders = [
  { id: "1", number: "JS-2025-0001", total: 1249, status: "W realizacji", placedAt: "2025-02-01T12:30:00Z" },
  { id: "2", number: "JS-2025-0002", total: 499, status: "Wysłane", placedAt: "2025-01-22T08:15:00Z" },
];

export default function OrdersPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Twoje zamówienia</h1>
        <p className="text-sm text-slate-300">Monitoruj status i szczegóły zamówień.</p>
      </div>

      <div className="grid gap-4">
        {orders.map((order) => (
          <Card key={order.id} className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-sm font-semibold text-white">{order.number}</div>
              <div className="text-xs text-slate-400">{formatDate(order.placedAt)}</div>
            </div>
            <div className="text-sm text-slate-300">{order.status}</div>
            <div className="text-sm font-semibold text-primary">{formatMoney(order.total)}</div>
            <Link href={`/account/orders/${order.id}`} className="text-xs text-slate-300 hover:text-white">
              Szczegóły →
            </Link>
          </Card>
        ))}
      </div>
    </section>
  );
}