import Link from "next/link";

import { ProductCard } from "@/components/product/ProductCard";
import { getProducts } from "@/features/catalog/api";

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

export default async function HomePage({ searchParams }: Props) {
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
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
          Nie udało się pobrać listy produktów. Sprawdź konfigurację API.
        </div>
      </section>
    );
  }

  const prevHref = `/products?page=${Math.max(1, data.page - 1)}&pageSize=${data.pageSize}`;
  const nextHref = `/products?page=${Math.min(data.totalPages, data.page + 1)}&pageSize=${data.pageSize}`;

  const Pager = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-muted-foreground">
        Strona <span className="font-semibold text-foreground">{data.page}</span> /{" "}
        <span className="font-semibold text-foreground">{Math.max(1, data.totalPages)}</span>
      </div>

      <div className="flex items-center gap-2">
        {data.hasPrevious ? (
          <Link href={prevHref} className="inline-flex items-center justify-center rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition hover:border-accent hover:text-accent">
            ← Poprzednia
          </Link>
        ) : (
          <span className="inline-flex cursor-not-allowed items-center justify-center rounded-full border border-border bg-muted px-4 py-2 text-sm font-medium text-muted-foreground">
            ← Poprzednia
          </span>
        )}

        {data.hasNext ? (
          <Link href={nextHref} className="inline-flex items-center justify-center rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition hover:bg-accent/90">
            Następna →
          </Link>
        ) : (
          <span className="inline-flex cursor-not-allowed items-center justify-center rounded-full border border-border bg-muted px-4 py-2 text-sm font-medium text-muted-foreground">
            Następna →
          </span>
        )}
      </div>
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-10 md:py-14">
      <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
        <div className="rounded-[2rem] border border-border/80 bg-white p-6 shadow-soft md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Produkty</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground md:text-5xl">Nowoczesna biżuteria, lekki styl sklepu</h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
            Delikatna zieleń, onyks i nowoczesne akcenty fiolet-czerwień + pomarańcz-czerwień. Jedna spójna stylistyka na stronie głównej i paginacji.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">#newdrop</span>
            <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-700">#onyx</span>
            <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-700">#sale</span>
          </div>
        </div>

        <div className="rounded-[2rem] border border-border/80 bg-orange-red p-6 text-white shadow-card md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">Akcja limitowana</p>
          <h2 className="mt-3 text-2xl font-bold leading-tight">Stylowe warianty do -30%</h2>
          <p className="mt-2 text-sm text-white/85">Nowe kampanie codziennie. Najlepsze modele znikają najszybciej.</p>
          <Link href="/products" className="mt-6 inline-flex rounded-full bg-white px-5 py-2 text-sm font-semibold text-foreground transition hover:bg-white/90">
            Zobacz produkty
          </Link>
        </div>
      </div>

      <div className="mb-6 mt-8">{Pager}</div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-8">{Pager}</div>
    </section>
  );
}