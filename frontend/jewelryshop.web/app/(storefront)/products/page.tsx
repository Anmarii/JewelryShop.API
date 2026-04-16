import Image from "next/image";
import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";

import { ProductCard } from "@/components/product/ProductCard";
import { ProductsScrollRestore } from "@/components/product/ProductsScrollRestore";
import { getCollections, getProducts, type CollectionListItem } from "@/features/catalog/api";

type SearchParams = Record<string, string | string[] | undefined>;

type Props = {
  searchParams?: Promise<SearchParams>;
};

type CollectionCard = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl: string;
  accentClass: string;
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
  { id: "new", name: "Nowości", slug: "nowosci", description: "Najnowsze modele" },
  { id: "amber", name: "Bursztynowa", slug: "bursztynowa" },
  { id: "pearl", name: "Perłowa", slug: "perlowa" },
  { id: "sea", name: "Morze", slug: "morze" },
  { id: "ocean", name: "Ocean", slug: "ocean" },
  { id: "jungle", name: "Dżungla", slug: "jungla" },
  { id: "tropical", name: "Las tropikalny", slug: "las-tropikalny" },
  { id: "desert", name: "Pustynia", slug: "pustynia" },
];

const collectionVisuals: Record<string, Pick<CollectionCard, "imageUrl" | "accentClass">> = {
  nowosci: {
    imageUrl: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=80",
    accentClass: "from-zinc-900/70 via-zinc-700/40 to-transparent",
  },
  ocean: {
    imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80",
    accentClass: "from-cyan-900/70 via-blue-700/40 to-transparent",
  },
  morze: {
    imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    accentClass: "from-sky-900/70 via-blue-700/40 to-transparent",
  },
  bursztynowa: {
    imageUrl: "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1200&q=80",
    accentClass: "from-amber-900/70 via-orange-700/40 to-transparent",
  },
  perlowa: {
    imageUrl: "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1200&q=80",
    accentClass: "from-slate-900/70 via-slate-700/40 to-transparent",
  },
};

function mapCollectionsForCards(collections: CollectionListItem[]): CollectionCard[] {
  return collections.map((c) => {
    const visual =
      collectionVisuals[c.slug] ??
      ({
        imageUrl: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=80",
        accentClass: "from-zinc-900/70 via-zinc-800/40 to-transparent",
      } satisfies Pick<CollectionCard, "imageUrl" | "accentClass">);

    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      imageUrl: visual.imageUrl,
      accentClass: visual.accentClass,
    };
  });
}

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
    const normalized = apiCollections.length > 0 ? apiCollections : fallbackCollections;

    const hasNowosci = normalized.some((x) => x.slug === "nowosci");
    collections = hasNowosci
      ? normalized
      : [{ id: "new", name: "Nowości", slug: "nowosci", description: "Najnowsze modele" }, ...normalized];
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

  const collectionCards = mapCollectionsForCards(collections);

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

      <div className="rounded-[2rem] border border-border/80 bg-white p-6 shadow-soft md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Katalog</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground md:text-5xl">
          Szybkie przeglądanie produktów
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-muted-foreground md:text-base">
          Grid, filtrowanie i paginacja do sprawnego wyboru modelu. Jeśli chcesz wejść w klimat marki,
          otwórz stronę konkretnej kolekcji.
        </p>
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Kolekcje</h2>
          <Link href="/collections/ocean" className="text-sm font-medium text-accent hover:underline">
            Przykład premium →
          </Link>
        </div>

        <div className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2">
          {collectionCards.map((collection) => (
            <article
              key={collection.id}
              className="relative h-40 min-w-[250px] snap-start overflow-hidden rounded-2xl border border-border/80 shadow-soft"
            >
              <Image
                src={collection.imageUrl}
                alt={collection.name}
                fill
                className="object-cover"
                sizes="250px"
              />
              <div className={`absolute inset-0 bg-gradient-to-tr ${collection.accentClass}`} />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="text-sm font-semibold">{collection.name}</p>
                <p className="mt-1 line-clamp-2 text-xs text-white/90">
                  {collection.description || "Editorial i storytelling tej kolekcji"}
                </p>
                <div className="mt-3 flex gap-2">
                  <Link
                    href={`/products?page=1&pageSize=${data.pageSize}&collection=${encodeURIComponent(collection.slug)}`}
                    className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900"
                  >
                    Filtruj
                  </Link>
                  <Link
                    href={`/collections/${encodeURIComponent(collection.slug)}`}
                    className="rounded-full border border-white/80 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Otwórz kolekcję
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <details className="mt-8 rounded-3xl border border-border/80 bg-white p-5 shadow-soft" open>
        <summary className="cursor-pointer list-none text-sm font-semibold text-foreground">
          Filtr kolekcji w katalogu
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
        <p className="mt-3 text-xs text-muted-foreground">Aktualnie wybrano: {selectedCollectionName}</p>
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