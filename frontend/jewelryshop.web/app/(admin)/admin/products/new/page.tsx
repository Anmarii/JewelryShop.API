import Link from "next/Link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card} from "@/components/ui/card";

export default function NewProductPage() {
  return (
   
    <section className="space-y-6">
     <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Nowy produkt</h2>
            <p className="text-zinc-600">Dodaj produkt i podstawowe dane sprzedażowe.</p>
          </div>
          <Link href="/admin/products" className="text-sm font-medium text-lime-700 hover:text-lime-800">← Wróć do produktów</Link>
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input placeholder="Nazwa produktu" />
          <Input placeholder="SKU" />
          <Input placeholder="Cena" />
          <Input placeholder="Slug" />
          <div className="sm:col-span-2">
            <Input placeholder="Krótki opis" />
          </div>
        </div>

       <div className="mt-4 flex gap-3">
          <Button className="bg-lime-600 hover:bg-lime-700">Zapisz produkt</Button>
          <Button variant="outline">Zapisz jako szkic</Button>
        </div>
      </Card>
    </section>
  );
}