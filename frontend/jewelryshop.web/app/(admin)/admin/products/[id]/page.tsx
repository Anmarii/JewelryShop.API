import Link from "next/link";

type PageProps = {
  params: {
    id: string;
  };
};

export default function AdminProductPage({ params }: PageProps) {
  const { id } = params;

  return (
    <div className="p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          Edycja produktu
        </h1>

        <Link
          href="/admin/products"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Powrót do listy
        </Link>
      </header>

      <section className="rounded border p-4 bg-white">
        <p className="text-sm text-gray-500">ID produktu</p>
        <p className="font-mono">{id}</p>
      </section>

      <section className="rounded border p-4 bg-white">
        <h2 className="text-lg font-medium mb-2">Dane produktu</h2>

        <p className="text-sm text-gray-500">
          (tu później formularz edycji produktu)
        </p>
      </section>

      <section className="rounded border p-4 bg-white">
        <h2 className="text-lg font-medium mb-2">Warianty</h2>

        <Link
          href={`/admin/products/${id}/variants`}
          className="text-blue-600 hover:underline text-sm"
        >
          Zarządzaj wariantami →
        </Link>
      </section>
    </div>
  );
}
