import Link from "next/link";

import { Card } from "@/components/ui/card";

const const products = [
  { id: "1", name: "Naszyjnik Aura", sku: "NA-2025", status: "Aktywny" },
  { id: "2", name: "Bransoletka Lumi", sku: "BL-2025", status: "Aktywny" },
];

export default function AdminProductsPage() {
  return (
 <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">Produkty</h2>
          <p className="text-sm text-slate-300">Lista produktów dostępnych w sklepie.</p>
        </div>
        <Link href="/admin/products/new" className="text-sm text-primary hover:text-primary/80">
          + Dodaj produkt
        </Link>
      </div>
       <div className="grid gap-4">
        {products.map((product) => (
          <Card key={product.id} className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-sm font-semibold text-white">{product.name}</div>
              <div className="text-xs text-slate-400">SKU: {product.sku}</div>
            </div>
            <div className="text-sm text-slate-300">{product.status}</div>
            <Link href={`/admin/products/${product.id}`} className="text-xs text-slate-300 hover:text-white">
              Edytuj →
            </Link>
          </Card>
        ))}
      </div>
    </section>
  );
}