import Link from "next/link";

import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getOrders } from "@/lib/api/orders";

export default async function OrderPage(){
  const result = await getOrders(1, 20);
  
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Twoje zamówienia</h1>
        <p className="text-sm text-slate-300">Monitoruj status i szczegóły zamówień.</p>
      </div>

     {result.items.length === 0 ? (
        <Card className="p-6 text-sm text-slate-300">Brak zamówień.</Card>
      ) : (
        <div className="grid gap-4">
          {result.items.map((order) => (
            <Card key={order.id} className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-sm font-semibold text-white">{order.id}</div>
                <div className="text-xs text-slate-400">{formatDate(order.createdAt)}</div>
              </div>
              <div className="text-sm text-slate-300">{order.status}</div>
              <div className="text-sm font-semibold text-primary">{formatMoney(order.totalAmount)}</div>
              <Link href={`/account/orders/${order.id}`} className="text-xs text-slate-300 hover:text-white">
                Szczegóły →
              </Link>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}