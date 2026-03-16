import Link from "next/link";

import { Card } from "@/components/ui/card";

type ProductCollectionsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductCollectionsPage({ params }: ProductCollectionsPageProps) {
  const { id } = await params;

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-3xl font-bold text-zinc-900">Kolekcje produktu (krok 4/4)</h2>
        <p className="mt-2 text-zinc-600">
          Ostatni krok: przypisz produkt do kolekcji. Produkt jest gotowy do sprzedaży po dodaniu
          minimum jednego wariantu z ceną i stanem magazynowym.
        </p>
        <div className="mt-4 flex gap-4 text-sm font-medium">
          <Link href={`/admin/products/${id}/images`} className="text-lime-700 hover:text-lime-800">
            ← Wróć do zdjęć
          </Link>
          <Link href="/admin/products" className="text-lime-700 hover:text-lime-800">
            Zakończ i wróć do listy produktów
          </Link>
        </div>
      </Card>
    </section>
  );
}