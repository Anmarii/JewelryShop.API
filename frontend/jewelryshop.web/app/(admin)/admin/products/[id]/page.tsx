import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function ProductDetailsAdminPage({ params }: { params: { id: string } }) {
  return (
   
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-white">Produkt #{params.id}</h2>
          <p className="text-sm text-slate-300">Zaktualizuj opis, ceny i warianty.</p>
        </div>
        <Link href={`/admin/products/${params.id}/variants`} className="text-sm text-primary hover:text-primary/80">
          Zarządzaj wariantami →
        </Link>
      
      </div>

      <Card className="grid gap-4">
        <Input placeholder="Nazwa produktu" />
        <Input placeholder="Opis" />
        <Input placeholder="Cena" />
        <div className="flex gap-3">
          <Button>Zapisz</Button>
          <Button variant="outline">Ukryj produkt</Button>
        </div>
      </Card>
    </section>
  );
}
