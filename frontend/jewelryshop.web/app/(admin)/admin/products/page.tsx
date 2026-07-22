"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Card } from "@/components/ui/card";
import { ApiError } from "@/lib/api/client";
import { deleteAdminProduct, getProducts, ProductListItem } from "@/features/catalog/api";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadProducts() {
      setLoading(true);
      setError(null);

      try {
        const response = await getProducts(page, pageSize);
        if (!isActive) return;
        setProducts(response.items);
        setTotalItems(response.totalItems ?? 0);
      } catch (err) {
        if (!isActive) return;

        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("Nie udało się pobrać produktów.");
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      isActive = false;
    };
  }, [page]);

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
   async function removeProduct(product: ProductListItem) {
    if (!confirm(`Usunąć produkt "${product.name}"? Tej operacji nie można cofnąć.`)) return;
    await deleteAdminProduct(product.id);
    setProducts((items) => items.filter((item) => item.id !== product.id));
    setTotalItems((count) => Math.max(0, count - 1));
  }


  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Produkty</h2>
            <p className="text-zinc-600">Katalog produktów i szybkie przejście do edycji.</p>
          </div>
          <Link href="/admin/products/new" className="rounded-lg bg-lime-600 px-4 py-2 text-sm font-medium text-white hover:bg-lime-700">
            + Dodaj produkt
          </Link>
        </div>
      </Card>

      {loading ? <p className="text-sm text-zinc-600">Ładowanie produktów…</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {!loading && !error ? (
        <div className="space-y-3">
          {products.length === 0 ? (
            <Card className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600 shadow-sm">
              Brak produktów do wyświetlenia.
            </Card>
          ) : null}

          <Card className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="grid grid-cols-[1.2fr_1fr_130px_190px] gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              <span>Produkt</span><span>Wariant</span><span>Stan</span><span>Akcje</span>
            </div>
          {products.map((product) => (
            <div key={product.id} className="grid grid-cols-[1.2fr_1fr_130px_190px] gap-3 border-b border-zinc-100 px-4 py-3 last:border-b-0">
              <div className="grid gap-2 md:grid-cols-[1.2fr_1fr_auto] md:items-center">
                <div>
                  <div className="font-semibold text-zinc-900">{product.name}</div>
                  <div className="text-xs text-zinc-500">Slug: {product.slug}</div>
                  <div className="text-xs text-zinc-500">Ilość: {product.totalQuantity ?? 0}</div>
                </div>

                <div>
                  <span className="inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                    {product.hasVariants ? "Warianty gotowe" : "Bez wariantów"}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Link href={`/admin/products/${product.id}/edit`} className="text-sm font-medium text-lime-700 hover:text-lime-800">Edytuj</Link>
                  <Link href={`/admin/products/${product.id}/variants`} className="text-sm font-medium text-zinc-700 hover:text-zinc-900">Wariant</Link>
                  <button type="button" onClick={() => void removeProduct(product)} className="text-sm font-medium text-red-600 hover:text-red-700">Usuń</button>
                </div>
              </div>
            </div>
          ))}
          </Card>

          <Card className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-600">
                Strona {page} / {totalPages} • Łącznie produktów: {totalItems}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Poprzednia
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Następna
                </button>
              </div>
            </div>
          </Card>
        </div>
      ) : null}
    </section>
  );
}