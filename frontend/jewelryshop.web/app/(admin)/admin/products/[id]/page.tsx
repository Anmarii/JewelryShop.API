import Link from "next/link";

import { Card } from "@/components/ui/card";

type ProductDetailsAdminPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductDetailsAdminPage({ params }: ProductDetailsAdminPageProps) {
  const { id } = await params;

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Produkt #{id}</h2>
            <p className="text-zinc-600">
              Produkt utworzony. Następnie dodaj wariant, zdjęcia i przypisanie do kolekcji.
            </p>
          </div>
          <Link href={`/admin/products/${id}/variants`} className="text-sm font-medium text-lime-700 hover:text-lime-800">
            Krok 2: zarządzaj wariantami →
          </Link>
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <ol className="list-decimal space-y-2 pl-4 text-sm text-zinc-700">
          <li>Krok 1: utwórz produkt (Name, Description, MetaDescription, IsActive).</li>
          <li>Krok 2: dodaj minimum 1 wariant z ceną i ilością magazynową.</li>
          <li>Krok 3: dodaj zdjęcia i ustaw główne.</li>
          <li>Krok 4: przypisz produkt do kolekcji.</li>
        </ol>
      </Card>
    </section>
  );
}