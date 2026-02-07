import Link from "next/link";

type PageProps = {
  params: {
    id: string;
  };
};

export default function AdminProductVariantsPage({ params }: PageProps) {
  const { id } = params;

  return (
    <div className="p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          Warianty produktu
        </h1>

        <Link
          href={`/admin/products/${id}`}
          className="text-sm text-blue-600 hover:underline"
        >
          ← Powrót do produktu
        </Link>
      </header>

      <section className="rounded border p-4 bg-white">
        <p className="text-sm text-gray-500">ID produktu</p>
        <p className="font-mono">{id}</p>
      </section>

      <section className="rounded border p-4 bg-white space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Lista wariantów</h2>

          <button
            className="px-3 py-1.5 rounded bg-black text-white text-sm hover:bg-gray-800"
          >
            + Dodaj wariant
          </button>
        </div>

        <p className="text-sm text-gray-500">
          (tu później tabela wariantów: SKU, cena, stan magazynowy, cechy)
        </p>
      </section>
    </div>
  );
}
