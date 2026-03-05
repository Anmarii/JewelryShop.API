import { ProductCard } from "@/components/product/ProductCard";
import Link from "next/link";
import { getProducts } from "@/lib/api/products";

type SearchParams = {
  page?: string;
  pageSize?: string;
};

type Props = {
  searchParams?: Promise<SearchParams>;
};

function toInt(value: string | undefined, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export default async function ProductsPage({ searchParams }: Props) {
  const sp = (await searchParams) ?? {};
  const page = toInt(sp.page, 1);
  const pageSize = toInt(sp.pageSize, 12);

  let data;
  let hasError = false;

  try {
    data = await getProducts(page, pageSize);
  } catch {
    hasError = true;
  }

  if (hasError || !data) {
    return (
      <section className="mx-auto w-full max-w-6xl px-6 py-16 md:py-24">
        <div className="rounded-3xl bg-white/70 p-6 text-sm text-zinc-800 shadow-sm ring-1 ring-red-500/20">
          Nie udało się pobrać listy produktów. Sprawdź konfigurację API.
        </div>
      </section>
    );
  }

  const prevHref = `/products?page=${Math.max(1, data.page - 1)}&pageSize=${data.pageSize}`;
  const nextHref = `/products?page=${Math.min(data.totalPages, data.page + 1)}&pageSize=${data.pageSize}`;

  const Pager = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-zinc-600">
        Strona <span className="font-medium text-zinc-900">{data.page}</span> /{" "}
        <span className="font-medium text-zinc-900">{Math.max(1, data.totalPages)}</span>
      </div>

      <div className="flex items-center gap-2">
        {data.hasPrevious ? (
          <Link
            href={prevHref}
            className="inline-flex items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#9a7b4f]/40"
          >
             Poprzednia
          </Link>
        ) : (
          <span className="inline-flex cursor-not-allowed items-center justify-center rounded-full bg-zinc-200 px-4 py-2 text-sm font-medium text-zinc-500">
            ← Poprzednia
          </span>
        )}

        {data.hasNext ? (
          <Link
            href={nextHref}
            className="inline-flex items-center justify-center rounded-full bg-white/70 px-4 py-2 text-sm font-medium text-zinc-900 shadow-sm ring-1 ring-black/5 transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#9a7b4f]/40"
          >
            Następna →
          </Link>
        ) : (
          <span className="inline-flex cursor-not-allowed items-center justify-center rounded-full bg-zinc-200 px-4 py-2 text-sm font-medium text-zinc-500">
            Następna →
          </span>
        )}
      </div>
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-12 md:py-16">
      <div className="mb-8 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 md:text-4xl">Produkty</h1>
          <p className="mt-2 text-sm text-zinc-600">Wybierz biżuterię dopasowaną do siebie.</p>
        </div>
      </div>

      <div className="mb-6">{Pager}</div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-8">{Pager}</div>
    </section>
  );
}