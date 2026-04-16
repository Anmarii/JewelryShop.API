"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { getAdminProductById, type ProductDetails } from "@/features/catalog/api";

export default function ProductDetailsAdminPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id;
  const [product, setProduct] = useState<ProductDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;
    getAdminProductById(productId)
      .then(setProduct)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Nie udało się pobrać produktu."))
      .finally(() => setLoading(false));
  }, [productId]);

  const completeness = useMemo(() => {
    const hasVariant = (product?.variants?.length ?? 0) > 0;
    const hasMainImage = !!product?.mainImageUrl || (product?.imageUrls?.length ?? 0) > 0;
    const hasDescription = !!product?.description?.trim();
    const isComplete = hasVariant && hasMainImage && hasDescription;

    return { hasVariant, hasMainImage, hasDescription, isComplete };
  }, [product]);

  if (!productId) return <Card>Brak identyfikatora produktu.</Card>;
  if (loading) return <Card>Ładowanie produktu...</Card>;
  if (error || !product) return <Card className="border-red-200 bg-red-50 text-red-700">{error || "Nie znaleziono produktu."}</Card>;

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">{product.name}</h2>
            <p className="text-zinc-600">Slug: {product.slug}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/products/${product.id}/edit`} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
              Edytuj produkt
            </Link>
            <Link href={`/admin/products/${product.id}/variants`} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
              Warianty
            </Link>
            <Link href={`/admin/products/${product.id}/images`} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
              Zdjęcia
            </Link>
            <Link href={`/admin/products/${product.id}/collections`} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
              Kolekcje
            </Link>
          </div>
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="text-xl font-semibold text-zinc-900">Status kompletności</h3>
        <div className="mt-3 space-y-2 text-sm text-zinc-700">
          <p>Produkt zapisany ✅</p>
          <p>Liczba wariantów: {product.variants.length}</p>
          <p>Status katalogowy: {completeness.isComplete ? "kompletny" : "szkic / niekompletny"}</p>
          {!completeness.isComplete && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
              Produkt nie ma jeszcze pełnych danych sprzedażowych (wariant, zdjęcie główne, opis) i nie może być poprawnie aktywowany do sprzedaży.
            </p>
          )}
        </div>
      </Card>
    </section>
  );
}