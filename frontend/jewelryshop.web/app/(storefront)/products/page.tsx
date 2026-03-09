import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";

import { ProductCard } from "@/components/product/ProductCard";
import { ProductsScrollRestore } from "@/components/product/ProductsScrollRestore";
import { getCollections, getProducts, type CollectionListItem } from "@/lib/api/products";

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

const fallbackCollections: CollectionListItem[] = [
  { id: "amber", name: "Bursztynowa", slug: "bursztynowa" },
  { id: "pearl", name: "Perłowa", slug: "perlowa" },
  { id: "sea", name: "Morze", slug: "morze" },
  { id: "ocean", name: "Ocean", slug: "ocean" },
  { id: "jungle", name: "Dżungla", slug: "jungla" },
  { id: "tropical", name: "Las tropikalny", slug: "las-tropikalny" },
  { id: "desert", name: "Pustynia", slug: "pustynia" },
];

export default async function ProductsPage({ searchParams }: Props) {
  noStore();

  const sp = (await searchParams) ?? {};
  const page = toInt(sp.page, 1);
  const pageSize = toInt(sp.pageSize, 12);
  const selectedCollection = pickFirst(sp.collection)?.trim() || "";

  let data;
  let hasError = false;

  let collections: CollectionListItem[] = fallbackCollections;
  try {
    const apiCollections = await getCollections();
    if (apiCollections.length > 0) {
      collections = apiCollections;
    }
  } catch {
    // fallback do statycznych nazw kolekcji
  }

  try {
    data = await getProducts(page, pageSize, selectedCollection || undefined);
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

  const collectionQs = selectedCollection ? `&collection=${encodeURIComponent(selectedCollection)}` : "";

  const prevHref = `/products?page=${Math.max(1, data.page - 1)}&pageSize=${data.pageSize}${collectionQs}`;
  const nextHref = `/products?page=${Math.min(Math.max(1, data.totalPages), data.page + 1)}&pageSize=${data.pageSize}${collectionQs}`;

  const allProductsHref = `/products?page=1&pageSize=${data.pageSize}`;

  const selectedCollectionName =
    collections.find((x) => x.slug === selectedCollection)?.name ||
    (selectedCollection ? selectedCollection : "Wszystkie produkty");

  const Pager = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-muted-foreground">
        Strona <span className="font-semibold text-foreground">{data.page}</span> /{" "}
        <span className="font-semibold text-foreground">{Math.max(1, data.totalPages)}</span>
      </div>

      <div className="flex items-center gap-2">
        {data.hasPrevious ? (
          <Link
            href={prevHref}
            className="inline-flex items-center justify-center rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition hover:border-accent hover:text-accent"
          >
            ← Poprzednia
          </Link>
        ) : (
          <span className="inline-flex cursor-not-allowed items-center justify-center rounded-full border border-border bg-muted px-4 py-2 text-sm font-medium text-muted-foreground">
            ← Poprzednia
          </span>
        )}

        {data.hasNext ? (
          <Link
            href={nextHref}
            className="inline-flex items-center justify-center rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition hover:bg-accent/90"
          >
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
      <ProductsScrollRestore />

      <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
        <div className="rounded-[2rem] border border-border/80 bg-white p-6 shadow-soft md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Produkty</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground md:text-5xl">
            Nowoczesna biżuteria, lekki styl sklepu
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
            Koniec rainforest mood: jedna spójna estetyka na całej stronie. Delikatna zieleń,
            onyks i nowoczesne akcenty dla lepszej czytelności oraz wygody zakupów.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">#newdrop</span>
            <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-700">#style</span>
            <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-700">#sale</span>
          </div>
        </div>

        <div className="rounded-[2rem] border border-border/80 bg-violet-red p-6 text-white shadow-card md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
            Kampania dnia
          </p>
          <h2 className="mt-3 text-2xl font-bold leading-tight">Warianty i nowości do -30%</h2>
          <p className="mt-2 text-sm text-white/85">
            Kolory sezonu: fiolet, onyx, pomarańcz i czerwień. Oferta wygasa o 23:59.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex rounded-full bg-white px-5 py-2 text-sm font-semibold text-foreground transition hover:bg-white/90"
          >
            Sprawdź okazje
          </Link>
        </div>
      </div>

      <details className="mt-8 rounded-3xl border border-border/80 bg-white p-5 shadow-soft" open>
        <summary className="cursor-pointer list-none text-sm font-semibold text-foreground">
          Kolekcje tematyczne — kliknij, aby rozwinąć / zwinąć
        </summary>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={allProductsHref}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              selectedCollection
                ? "border border-border bg-white text-foreground hover:border-accent hover:text-accent"
                : "bg-accent text-accent-foreground"
            }`}
          >
            Wszystkie
          </Link>

          {collections.map((collection) => {
            const href = `/products?page=1&pageSize=${data.pageSize}&collection=${encodeURIComponent(collection.slug)}`;
            const active = selectedCollection === collection.slug;

            return (
              <Link
                key={collection.id}
                href={href}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-accent text-accent-foreground"
                    : "border border-border bg-white text-foreground hover:border-accent hover:text-accent"
                }`}
                title={collection.description ?? collection.name}
              >
                {collection.name}
              </Link>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Aktualnie wybrano: {selectedCollectionName}
        </p>
      </details>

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