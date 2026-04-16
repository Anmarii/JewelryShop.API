"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { createProductVariant, ProductVariant } from "@/features/catalog/api";

export default function ProductVariantsPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;

  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [size, setSize] = useState("");
  const [material, setMaterial] = useState("");
  const [color, setColor] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!productId) {
      setError("Brak identyfikatora produktu w adresie.");
      return;
    }

    try {
      const variant = await createProductVariant(productId, {
        size,
        material,
        color,
        price: Number(price),
        quantity: Number(quantity),
      });

      setVariants((previous) => [variant, ...previous]);
      setSize("");
      setMaterial("");
      setColor("");
      setPrice("");
      setQuantity("");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Nie udało się utworzyć wariantu.");
      }
    }
  }

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Warianty produktu (krok 2/4)</h2>
            <p className="text-zinc-600">Podajesz parametry biznesowe, backend generuje ID i SKU.</p>
          </div>
          <Link href={`/admin/products/${productId}`} className="text-sm font-medium text-lime-700 hover:text-lime-800">
            ← Wróć do produktu
          </Link>
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={onSubmit}>
          <Input placeholder="Size" value={size} onChange={(event) => setSize(event.target.value)} />
          <Input placeholder="Material" value={material} onChange={(event) => setMaterial(event.target.value)} />
          <Input placeholder="Color" value={color} onChange={(event) => setColor(event.target.value)} />
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="Price"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            required
          />
          <Input
            type="number"
            min="0"
            placeholder="Quantity"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            required
          />

          {error ? <p className="sm:col-span-2 text-sm text-red-600">{error}</p> : null}

          <div className="sm:col-span-2 flex items-center gap-3">
            <Button type="submit" className="bg-lime-600 hover:bg-lime-700">
              Dodaj wariant
            </Button>
            <Link href={`/admin/products/${productId}/images`} className="text-sm font-medium text-lime-700 hover:text-lime-800">
              Dalej: zdjęcia →
            </Link>
          </div>
        </form>
      </Card>

      <div className="space-y-3">
        {variants.map((variant) => (
          <Card key={variant.id} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="grid gap-2 md:grid-cols-[1fr_140px_140px] md:items-center">
              <div className="font-semibold text-zinc-900">SKU: {variant.sku}</div>
              <div className="text-sm text-zinc-700">Stock: {variant.quantity}</div>
              <div className="text-sm text-zinc-700">Cena: {variant.price} zł</div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}