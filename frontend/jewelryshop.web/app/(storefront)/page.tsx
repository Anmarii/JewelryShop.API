import { ProductCard } from "@/components/product/ProductCard";
import Link from "next/link";
import { getProducts } from "@/lib/api/products";

type Props = {
  searchParams?: { page?: string; pageSize?: string };
};

function toInt(value: string | undefined, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export default async function ProductsPage({ searchParams }: Props) {
  const page = toInt(searchParams?.page, 1);
  const pageSize = toInt(searchParams?.pageSize, 12);

  let data;
  let hasError = false;

  try {
    data = await getProducts(page, pageSize);
  } catch {
    hasError = true;
  }

  if (hasError || !data) {
    return (
      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="rounded-3xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-200">
          Nie udało się pobrać listy produktów. Sprawdź konfigurację API.
        </div>
      </section>
    );
  }

  const prevHref = `/products?page=${Math.max(1, data.page - 1)}&pageSize=${data.pageSize}`;
  const nextHref = `/products?page=${Math.min(data.totalPages, data.page + 1)}&pageSize=${data.pageSize}`;

  const Pager = (
    <div className="flex items-center justify-between gap-4">
      <div className="text-sm text-slate-300">
        Strona <span className="font-semibold text-white">{data.page}</span> /{" "}
        <span className="font-semibold text-white">{Math.max(1, data.totalPages)}</span>
      </div>

      <div className="flex items-center gap-2">
        {data.hasPrevious ? (
          <Link
            href={prevHref}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white hover:bg-white/10"
          >
            ← Poprzednia
          </Link>
        ) : (
          <span className="cursor-not-allowed rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-500">
            ← Poprzednia
          </span>
        )}

        {data.hasNext ? (
          <Link
            href={nextHref}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white hover:bg-white/10"
          >
            Następna →
          </Link>
        ) : (
          <span className="cursor-not-allowed rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-500">
            Następna →
          </span>
        )}
      </div>
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold text-white">Produkty</h1>
        <p className="text-sm text-slate-300">
          Wybierz spośród starannie przygotowanych kolekcji, dopasowanych do codziennych i wyjątkowych okazji.
        </p>
      </div>

      {/* PAGINACJA GÓRA */}
      <div className="mb-6">{Pager}</div>

      {/* LISTA */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {data.items.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {/* PAGINACJA DÓŁ */}
      <div className="mt-8">{Pager}</div>
    </section>
  );
}
