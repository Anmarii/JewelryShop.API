"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { createProductVariant, deleteProductVariant, getAdminProductById, updateProductVariant, ProductVariant } from "@/features/catalog/api";

export default function ProductVariantsPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;

  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [form, setForm] = useState({ sku: "", size: "", material: "", color: "", price: "", quantity: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;
    getAdminProductById(productId).then((product) => setVariants(product.variants ?? [])).catch(() => setError("Nie udało się pobrać wariantu."));
  }, [productId]);

  const hasVariant = variants.length >= 1;

  function edit(variant: ProductVariant) {
    setEditingId(variant.id);
    setForm({ sku: variant.sku ?? "", size: variant.size ?? "", material: variant.material ?? "", color: variant.color ?? "", price: String(variant.price), quantity: String(variant.quantity) });
  }

  function resetForm() {
    setEditingId(null);
    setForm({ sku: "", size: "", material: "", color: "", price: "", quantity: "" });
  }
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!productId) {
      setError("Brak identyfikatora produktu w adresie.");
      return;
    }

    try {
      const payload = { size: form.size, material: form.material, color: form.color, price: Number(form.price), quantity: Number(form.quantity) };
      const variant = editingId
        ? await updateProductVariant(editingId, { ...payload, sku: form.sku })
        : await createProductVariant(productId, payload);

      setVariants((previous) => editingId ? previous.map((item) => item.id === variant.id ? variant : item) : [variant]);
      resetForm();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Nie udało się zapisać wariantu.");
    }
  }

  async function remove(variant: ProductVariant) {
    if (!confirm(`Usunąć wariant ${variant.sku}?`)) return;
    await deleteProductVariant(variant.id);
    setVariants([]);
    if (editingId === variant.id) resetForm();
  }
  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Warianty produktu (krok 2/4)</h2>
            <p className="text-zinc-600">Produkt może mieć dokładnie jeden wariant sprzedaży z ceną i stanem magazynowym</p>
          </div>
          <Link href={`/admin/products/${productId}`} className="text-sm font-medium text-lime-700 hover:text-lime-800">← Wróć do produktu</Link>
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={onSubmit}>
           {editingId ? <Input placeholder="SKU" value={form.sku} onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))} /> : null}
          <Input placeholder="Rozmiar" value={form.size} onChange={(e) => setForm((p) => ({ ...p, size: e.target.value }))} disabled={hasVariant && !editingId} />
          <Input placeholder="Materiał" value={form.material} onChange={(e) => setForm((p) => ({ ...p, material: e.target.value }))} disabled={hasVariant && !editingId} />
          <Input placeholder="Kolor" value={form.color} onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))} disabled={hasVariant && !editingId} />
          <Input type="number" min="0" step="0.01" placeholder="Cena" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} disabled={hasVariant && !editingId} required />
          <Input type="number" min="0" placeholder="Ilość" value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))} disabled={hasVariant && !editingId} required />

          {hasVariant && !editingId ? <p className="sm:col-span-2 text-sm text-amber-700">Ten produkt ma już wariant. Możesz go edytować albo usunąć, zanim dodasz nowy.</p> : null}
          {error ? <p className="sm:col-span-2 text-sm text-red-600">{error}</p> : null}

          <div className="sm:col-span-2 flex items-center gap-3">
           <Button type="submit" className="bg-lime-600 hover:bg-lime-700" disabled={hasVariant && !editingId}>{editingId ? "Zapisz wariant" : "Dodaj wariant"}</Button>
            {editingId ? <Button type="button" variant="outline" onClick={resetForm}>Anuluj edycję</Button> : null}
            <Link href={`/admin/products/${productId}/images`} className="text-sm font-medium text-lime-700 hover:text-lime-800">Dalej: zdjęcia →</Link>
          </div>
        </form>
      </Card>

      <div className="space-y-3">
        {variants.map((variant) => (
          <Card key={variant.id} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="grid gap-2 md:grid-cols-[1fr_120px_120px_150px] md:items-center">
              <div className="font-semibold text-zinc-900">SKU: {variant.sku}</div>
              <div className="text-sm text-zinc-700">Stock: {variant.quantity}</div>
              <div className="text-sm text-zinc-700">Cena: {variant.price} zł</div>
              <div className="flex gap-2"><button onClick={() => edit(variant)} className="text-sm font-medium text-lime-700">Edytuj</button><button onClick={() => void remove(variant)} className="text-sm font-medium text-red-600">Usuń</button></div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}