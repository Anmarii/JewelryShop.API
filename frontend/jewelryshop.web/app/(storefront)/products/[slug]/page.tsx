import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductDetailsClient } from "@/components/product/ProductDetailsClient";
import { getProductBySlug } from "@/lib/api/products";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function ProductDetailsPage({ params }: Props) {
  const { slug } = await params;

  try {
    const product = await getProductBySlug(slug);

    return (
      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        {/* MINI HERO / breadcrumb */}
        <div className="relative mb-8 overflow-hidden rounded-3xl border border-border bg-amazon-hero shadow-soft">
          <div className="pointer-events-none absolute inset-0 bg-leaf-pattern bg-repeat opacity-50 [background-size:240px_240px]" />
          <div className="pointer-events-none absolute inset-0 bg-rain-sheen opacity-35 animate-rain-drift" />

          <div className="relative p-6 sm:p-7">
            <div className="mb-3 text-sm text-muted-foreground">
              <Link href="/products" className="hover:opacity-80">
                ← Wróć do produktów
              </Link>
            </div>

            <div className="text-xl font-semibold text-foreground sm:text-2xl">
              {product.name}
            </div>

            <div className="mt-1 text-sm text-muted-foreground">
              Kolekcja inspirowana tropikalnym lasem — mokry połysk i zielona głębia.
            </div>
          </div>
        </div>

        {/* DETAILS GRID */}
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-card">
          <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-60" />

          <div className="relative p-6 sm:p-8">
            <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
              <ProductGallery images={product.imageUrls} name={product.name} />
              <ProductDetailsClient product={product} />
            </div>
          </div>
        </div>
      </section>
    );
  } catch (e) {
    console.error("getProductBySlug failed", e);
    notFound();
  }
}