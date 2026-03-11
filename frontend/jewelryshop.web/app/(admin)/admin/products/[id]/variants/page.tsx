import Link from "next/link";
import { Card } from "@/components/ui/card";

const variants = [
  { id: "1", sku: "NA-2025-GLD", stock: 12 , price:"129,00"},
  { id: "2", sku: "NA-2025-SLV", stock: 7 , price:"129,00"},
];

export default function ProductVariantsPage({ params }: { params: { id: string } }) {
  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Warianty produktu #{params.id}</h2>
            <p className="text-zinc-600">Szybka kontrola stocku i cen wariantów.</p>
          </div>
          <Link href={`/admin/products/${params.id}`} className="text-sm font-medium text-lime-700 hover:text-lime-800">← Wróć do produktu</Link>
        </div>
      </Card>

      <div className="space-y-3">
        {variants.map((variant) => (
         <Card key={variant.id} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="grid gap-2 md:grid-cols-[1fr_140px_140px_auto] md:items-center">
              <div>
                <div className="font-semibold text-zinc-900">{variant.sku}</div>
              </div>
              <div className="text-sm text-zinc-700">Stock: {variant.stock}</div>
              <div className="text-sm text-zinc-700">Cena: {variant.price} zł</div>
              <button className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">Edytuj</button>
            </div>
            
          </Card>
        ))}
      </div>
    </section>
  );
}