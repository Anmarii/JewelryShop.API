import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getCollections, getProducts } from "@/features/catalog/api";

type Props = {
  params: Promise<{ slug: string }>;
};

type EditorialContent = {
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  intro: string;
  sections: Array<{ title: string; text: string; imageUrl: string }>;
};

const editorialMap: Record<string, EditorialContent> = {
  ocean: {
    heroTitle: "Ocean",
    heroSubtitle: "Kolekcja inspirowana spokojem głębin, chłodnym światłem i ruchem fal.",
    heroImageUrl:
      "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1600&q=80",
    intro:
      "To opowieść o balansie: miękkie linie, chłodne refleksy i elegancja, która zostaje na długo.",
    sections: [
      {
        title: "Światło i tekstura",
        text: "W tej linii łączymy chłodne połyski z organicznym ruchem. Każdy detal ma odbijać naturalny rytm wody.",
        imageUrl:
          "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1400&q=80",
      },
      {
        title: "Spokój formy",
        text: "Proste bryły i miękkie przejścia kolorystyczne nadają całości premium, editorial charakter.",
        imageUrl:
          "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=80",
      },
    ],
  },
  nowosci: {
    heroTitle: "Nowości",
    heroSubtitle: "Świeże projekty i najnowsze premiery sezonu.",
    heroImageUrl:
      "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80",
    intro: "Kategoria nowości działa jak kolekcja: szybki dostęp do premier oraz świeżych stylizacji.",
    sections: [],
  },
};

const defaultEditorial: EditorialContent = {
  heroTitle: "Kolekcja",
  heroSubtitle: "Linia inspirowana naturą, światłem i nowoczesną formą.",
  heroImageUrl:
    "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1600&q=80",
  intro: "Poznaj historię kolekcji i wybierz model, który najlepiej podkreśli Twój styl.",
  sections: [],
};

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;

  let collections;
  try {
    collections = await getCollections();
  } catch {
    notFound();
  }

  const collection =
    collections.find((x) => x.slug === slug) ??
    (slug === "nowosci"
      ? { id: "new", slug: "nowosci", name: "Nowości", description: "Najnowsze premiery" }
      : null);
  if (!collection) notFound();

  let productsData;
  try {
    productsData = await getProducts(1, 50, slug === "nowosci" ? undefined : slug);
  } catch {
    notFound();
  }

  const editorial = editorialMap[slug] ?? {
    ...defaultEditorial,
    heroTitle: collection.name,
    heroSubtitle: collection.description || defaultEditorial.heroSubtitle,
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 md:py-14">
      <section className="relative overflow-hidden rounded-[2rem] border border-border/70">
        <Image
          src={editorial.heroImageUrl}
          alt={editorial.heroTitle}
          width={1600}
          height={500}
          className="h-[380px] w-full object-cover md:h-[500px]"
          priority
          sizes="(max-width: 768px) 100vw, 1200px"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-black/75 via-black/35 to-transparent" />
        <div className="absolute inset-0 flex items-end p-8 md:p-12">
          <div className="max-w-2xl text-white">
            <p className="text-xs uppercase tracking-[0.2em] text-white/80">Kolekcja</p>
            <h1 className="mt-2 text-4xl font-bold md:text-6xl">{editorial.heroTitle}</h1>
            <p className="mt-3 text-sm text-white/90 md:text-base">{editorial.heroSubtitle}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#produkty" className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-zinc-900">
                Zobacz produkty
              </a>
              <Link
                href={`/products?page=1&pageSize=12${slug === "nowosci" ? "" : `&collection=${encodeURIComponent(slug)}`}`}
                className="rounded-full border border-white/80 px-5 py-2 text-sm font-semibold text-white"
              >
                Kup kolekcję
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-3xl text-center">
        <p className="text-lg leading-8 text-zinc-700">{editorial.intro}</p>
      </section>

      {editorial.sections.length > 0 && (
        <section className="mt-12 space-y-10">
          {editorial.sections.map((section, idx) => (
            <article key={section.title} className="grid gap-6 md:grid-cols-2 md:items-center">
              <Image
                src={section.imageUrl}
                alt={section.title}
                width={1400}
                height={700}
                className={`h-72 w-full rounded-3xl object-cover ${idx % 2 === 1 ? "md:order-2" : ""}`}
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div className={idx % 2 === 1 ? "md:order-1" : ""}>
                <h2 className="text-2xl font-semibold text-zinc-900">{section.title}</h2>
                <p className="mt-3 text-zinc-600">{section.text}</p>
              </div>
            </article>
          ))}
        </section>
      )}

      <section id="produkty" className="mt-14">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-zinc-900">Produkty kolekcji</h2>
          <Link
            href={`/products?page=1&pageSize=12${slug === "nowosci" ? "" : `&collection=${encodeURIComponent(slug)}`}`}
            className="text-sm font-medium text-accent hover:underline"
          >
            Widok katalogowy →
          </Link>
        </div>

        <div className="space-y-8">
          {productsData.items.map((product) => (
            <article
              key={product.id}
              className="grid gap-6 rounded-3xl border border-border/70 bg-white p-5 shadow-soft md:grid-cols-[1.1fr_1fr] md:p-8"
            >
              <Image
                src={
                  product.mainImageUrl ||
                  "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1400&q=80"
                }
                alt={product.name}
                width={1400}
                height={880}
                className="h-80 w-full rounded-2xl object-cover md:h-[440px]"
                sizes="(max-width: 768px) 100vw, 55vw"
              />
              <div className="flex flex-col justify-center">
                <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">{collection.name}</p>
                <h3 className="mt-2 text-3xl font-semibold text-zinc-900">{product.name}</h3>
                {product.description && <p className="mt-3 text-zinc-600">{product.description}</p>}
                <div className="mt-6">
                  <Link
                    href={`/products/${encodeURIComponent(product.slug)}`}
                    className="inline-flex rounded-full bg-zinc-900 px-5 py-2 text-sm font-semibold text-white"
                  >
                    Zobacz produkt
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}