import { Card } from "@/components/ui/card";
const variants = [
  { id: "1", sku: "NA-2025-GLD", stock: 12 },
  { id: "2", sku: "NA-2025-SLV", stock: 7 },
];

export default function ProductVariantsPage({ params }: { params: { id: string } }) {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">Warianty produktu #{params.id}</h2>
        <p className="text-sm text-slate-300">Ustaw dostępność i ceny wariantów.</p>
      </div>

      <div className="grid gap-4">
        {variants.map((variant) => (
          <Card key={variant.id} className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-white">{variant.sku}</div>
              <div className="text-xs text-slate-400">Stan: {variant.stock}</div>
            </div>
            <button className="text-xs text-primary hover:text-primary/80">Edytuj</button>
          </Card>
        ))}
      </div>
    </section>
  );
}