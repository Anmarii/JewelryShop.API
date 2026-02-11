import Link from "next/link";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductGallery } from "@/components/product/ProductGallery";
import { VariantSelector } from "@/components/product/VariantSelector";
import { getProductBySlug } from "@/lib/api/products";
import { formatMoney } from "@/lib/format/money";

export default async function ProductDetailsPage({ params }: { params: { slug: string } }) {
  try {
    const product = await getProductBySlug(params.slug);

    return (
      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="mb-6 text-sm text-slate-400">
          <Link href="/products" className="hover:text-white">
            ← Wróć do produktów
          </Link>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <ProductGallery images={product.imageUrls} name={product.name} />

          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-semibold text-white">{product.name}</h1>
              <p className="text-sm text-slate-400">{product.slug}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-semibold text-primary">{formatMoney(product.price)}</span>
              <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                {product.quantity} dostępnych
              </span>
            </div>
            {product.description && <p className="text-sm text-slate-300">{product.description}</p>}
            <Card>
              <h2 className="text-base font-semibold text-white">Warianty</h2>
              <div className="mt-4">
                <VariantSelector variants={product.variants} />
              </div>
            </Card>
            <div className="flex flex-wrap gap-3">
              <Button>Dodaj do koszyka</Button>
              <Button variant="outline">Zapytaj o personalizację</Button>
            </div>
          </div>
        </div>
      </section>
    );
  } catch {
    notFound();
  }
}