import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductDetailsClient } from "@/components/product/ProductDetailsClient";
import { getProductBySlug } from "@/lib/api/products";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function ProductDetailsPage({ params }: Props) {
  const { slug } = await params; // <-- TO MUSI BYĆ await u Ciebie (Next 16.1)

  console.log("DETAIL slug =", slug);

  try {
    const product = await getProductBySlug(slug);

    return (
      <section className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="mb-6 text-sm text-slate-400">
          <Link href="/products" className="hover:text-white">
            ← Wróć do produktów
          </Link>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <ProductGallery images={product.imageUrls} name={product.name} />
          <ProductDetailsClient product={product} />
        </div>
      </section>
    );
  } catch (e) {
    console.error("getProductBySlug failed", e);
    notFound();
  }
}
