import Link from "next/link";

import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getOrderById } from "@/lib/api/orders";

type Props = { params: Promise<{ id: string }> };

export default async function OrderDetailsPage({ params }: Props) {
  const { id } = await params;
  const order = await getOrderById(id);

  return (
    <section className="space-y-6">
      <Link href="/account/orders" className="text-sm text-slate-400 hover:text-white">
        ← Wróć do zamówień
      </Link>

      <div>
        <h1 className="text-3xl font-semibold text-white">Zamówienie {order.id}</h1>
        <p className="text-sm text-slate-300">Status: {order.status}</p>
      </div>

      <Card>
        <div className="grid gap-4 text-sm text-slate-300 md:grid-cols-2">
          <div>
            <div className="text-xs text-slate-400">Data zamówienia</div>
            <div>{formatDate(order.createdAt)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Suma</div>
            <div className="text-primary">{formatMoney(order.totalAmount)}</div>
          </div>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold text-white">Pozycje</h2>
        <div className="space-y-2 text-sm text-slate-300">
          {order.items.map((item) => (
            <div key={item.productVariantId} className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div>
                <div>SKU: {item.skuSnapshot}</div>
                <div className="text-xs text-slate-400">Ilość: {item.quantity}</div>
              </div>
              <div className="text-primary">{formatMoney(item.lineTotalSnapshot)}</div>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}