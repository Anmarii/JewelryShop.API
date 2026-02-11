import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function NewProductPage() {
  return (
   
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">Nowy produkt</h2>
        <p className="text-sm text-slate-300">Dodaj nową pozycję do katalogu sklepu.</p>
      </div>

      <div className="grid gap-4 rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
        <Input placeholder="Nazwa produktu" />
        <Input placeholder="SKU" />
        <Input placeholder="Cena" />
        <Input placeholder="Slug" />
        <Button>Zapisz produkt</Button>
      </div>
    </section>
  );
}