import { ProductCard } from "@/components/product/ProductCard";
import Link from "next/link";
import { getProducts } from "@/lib/api/products";
import { unstable_noStore as noStore } from "next/cache";

type SearchParams = Record<string, string | string[] | undefined>;

type Props = {
  searchParams?: Promise<SearchParams>;
};

function pickFirst(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function toInt(value: string | string[] | undefined, fallback: number) {
  const n = Number(pickFirst(value));
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ProductsPage({ searchParams }: Props) {
  noStore();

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
      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="rounded-3xl border border-destructive/40 bg-destructive/10 p-6 text-sm text-foreground">
          Nie udało się pobrać listy produktów. Sprawdź konfigurację API.
        </div>
      </section>
    );
  }

  const prevHref = `/products?page=${Math.max(1, data.page - 1)}&pageSize=${data.pageSize}`;
  const nextHref = `/products?page=${Math.min(Math.max(1, data.totalPages), data.page + 1)}&pageSize=${data.pageSize}`;

  const Pager = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-muted-foreground">
        Strona{" "}
        <span className="font-semibold text-foreground">{data.page}</span> /{" "}
        <span className="font-semibold text-foreground">{Math.max(1, data.totalPages)}</span>
      </div>

      <div className="flex items-center gap-2">
        {data.hasPrevious ? (
          <Link
            href={prevHref}
            className="rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground shadow-soft hover:opacity-95"
          >
            ← Poprzednia
          </Link>
        ) : (
          <span className="cursor-not-allowed rounded-xl border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
            ← Poprzednia
          </span>
        )}

        {data.hasNext ? (
          <Link
            href={nextHref}
            className="rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground shadow-soft hover:opacity-95"
          >
            Następna →
          </Link>
        ) : (
          <span className="cursor-not-allowed rounded-xl border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
            Następna →
          </span>
        )}
      </div>
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-12">
      {/* HERO AMAZONII */}
      <div className="relative mb-10 overflow-hidden rounded-3xl border border-border bg-amazon-hero shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-leaf-pattern bg-repeat opacity-70 [background-size:240px_240px]" />
        <div className="pointer-events-none absolute inset-0 bg-rain-sheen opacity-60 animate-rain-drift" />
        <div className="pointer-events-none absolute -inset-16 bg-white/25 blur-3xl animate-mist-pulse" />

        <div className="relative p-8 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Amazon Rainforest mood
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Produkty
          </h1>

          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Zieleń koron drzew, mokry połysk deszczu i ciepłe złoto światła. Wybierz biżuterię, która ma klimat.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground shadow-soft">
              Kolekcje
            </span>
            <span className="rounded-xl bg-gold px-4 py-2 text-sm text-gold-foreground shadow-soft">
              Nowości ✨
            </span>
            <span className="rounded-xl border border-border bg-card/70 px-4 py-2 text-sm text-foreground backdrop-blur">
              Ręcznie robione
            </span>
          </div>
        </div>
      </div>

      {/* PAGINACJA GÓRA */}
      <div className="mb-6">{Pager}</div>

      {/* LISTA */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-70" />

        <div className="relative p-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>

      {/* PAGINACJA DÓŁ */}
      <div className="mt-8">{Pager}</div>
    </section>
  );
}