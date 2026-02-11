import Link from "next/link";

import { Card } from "@/components/ui/card";

const orders = [
  { id: "1001", customer: "Anna Kowalska", total: "1 249 zł", status: "W realizacji" },
  { id: "1002", customer: "Piotr Nowak", total: "499 zł", status: "Wysłane" },
];

export default function AdminOrdersPage() {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">Zamówienia</h2>
        <p className="text-sm text-slate-300">Monitoruj status realizacji zamówień.</p>
      </div>

      <div className="grid gap-4">
        {orders.map((order) => (
          <Card key={order.id} className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-sm font-semibold text-white">#{order.id}</div>
              <div className="text-xs text-slate-400">{order.customer}</div>
            </div>
            <div className="text-sm text-slate-300">{order.status}</div>
            <div className="text-sm text-primary">{order.total}</div>
            <Link href={`/admin/orders/${order.id}`} className="text-xs text-slate-300 hover:text-white">
              Szczegóły →
            </Link>
          </Card>
        ))}
      </div>
    </section>
  );
}