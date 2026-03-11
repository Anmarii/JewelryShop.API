import Link from "next/link";

import { Card } from "@/components/ui/card";

const products = [
  { id: "1", name: "Naszyjnik Aura", sku: "NA-2025", status: "Aktywny" },
  { id: "2", name: "Bransoletka Lumi", sku: "BL-2025", status: "Aktywny" },
];

export default function AdminProductsPage() {
  return (
    <section className="space-y-6">
        <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Produkty</h2>
            <p className="text-zinc-600">Katalog produktów i szybkie przejście do edycji.</p>
          </div>
          <Link href="/admin/products/new" className="rounded-lg bg-lime-600 px-4 py-2 text-sm font-medium text-white hover:bg-lime-700">
            + Dodaj produkt
          </Link>
        </div>
        </Card>

      <div className="space-y-3">
        {products.map((product) => (
          
          <Card key={product.id} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="grid gap-2 md:grid-cols-[1.2fr_1fr_auto] md:items-center">
              <div>
                <div className="font-semibold text-zinc-900">{product.name}</div>
                <div className="text-xs text-zinc-500">SKU: {product.sku}</div>
              </div>

              <div>
                <span className="inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">{product.status}</span>
              </div>

              <Link href={`/admin/products/${product.id}`} className="text-sm font-medium text-lime-700 hover:text-lime-800">
                Edytuj →
              </Link>
            </div>
           
          </Card>
        ))}
      </div>
    </section>
  );
}