import Link from "next/link";

import { Card } from "@/components/ui/card";

type ProductImagesPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductImagesPage({ params }: ProductImagesPageProps) {
  const { id } = await params;

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-3xl font-bold text-zinc-900">Zdjęcia produktu (krok 3/4)</h2>
        <p className="mt-2 text-zinc-600">
          To osobny krok: upload zdjęć i oznaczenie zdjęcia głównego.
        </p>
        <div className="mt-4 flex gap-4 text-sm font-medium">
          <Link href={`/admin/products/${id}/variants`} className="text-lime-700 hover:text-lime-800">
            ← Wróć do wariantów
          </Link>
          <Link href={`/admin/products/${id}/collections`} className="text-lime-700 hover:text-lime-800">
            Dalej: kolekcje →
          </Link>
        </div>
      </Card>
    </section>
  );
}