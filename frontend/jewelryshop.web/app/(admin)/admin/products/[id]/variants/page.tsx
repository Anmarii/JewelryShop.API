import { Card } from "@/components/ui/card";

const variants = [
  { id: "1", sku: "NA-2025-GLD", stock: 12 },
  { id: "2", sku: "NA-2025-SLV", stock: 7 },
];

export default function ProductVariantsPage({ params }: { params: { id: string } }) {
  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-border bg-white p-6 shadow-soft">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Warianty</p>
        <h2 className="mt-2 text-2xl font-semibold text-foreground">Warianty produktu #{params.id}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Ustaw dostępność i ceny wariantów w nowym, czytelnym widoku.</p>
      </div>

      <div className="grid gap-4">
        {variants.map((variant) => (
          <Card key={variant.id} className="flex items-center justify-between border-border/80 bg-white p-5">
            <div>
              <div className="text-sm font-semibold text-foreground">{variant.sku}</div>
              <div className="text-xs text-muted-foreground">Stan: {variant.stock}</div>
            </div>
            <button className="rounded-full bg-onyx px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90">Edytuj</button>
          </Card>
        ))}
      </div>
    </section>
  );
}