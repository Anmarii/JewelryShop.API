import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function ProductDetailsAdminPage({ params }: { params: { id: string } }) {
  return (
   
    <section className="space-y-6">
    <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Produkt #{params.id}</h2>
            <p className="text-zinc-600">Edycja opisu, cen i konfiguracji produktu.</p>
          </div>
          <Link href={`/admin/products/${params.id}/variants`} className="text-sm font-medium text-lime-700 hover:text-lime-800">
            Zarządzaj wariantami →
          </Link>
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input placeholder="Nazwa produktu" />
          <Input placeholder="Slug" />
          <div className="sm:col-span-2">
            <Input placeholder="Opis" />
          </div>
          <Input placeholder="Cena bazowa" />
          <Input placeholder="Status (np. aktywny)" />
          </div>
          <div className="mt-4 flex gap-3">
          <Button className="bg-lime-600 hover:bg-lime-700">Zapisz</Button>
          <Button variant="outline">Ukryj produkt</Button>
        </div>
      </Card>
    </section>
  );
}
