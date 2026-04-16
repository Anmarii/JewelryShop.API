"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { createProduct } from "@/features/catalog/api";

export default function NewProductPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const created = await createProduct({
        name,
        description,
        metaDescription,
        isActive,
      });

      router.push(`/admin/products/${created.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Nie udało się utworzyć produktu.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900">Nowy produkt (krok 1/4)</h2>
            <p className="text-zinc-600">
              Wpisujesz tylko dane biznesowe. ID, slug i SKU wygeneruje backend.
            </p>
          </div>
          <Link href="/admin/products" className="text-sm font-medium text-lime-700 hover:text-lime-800">
            ← Wróć do produktów
          </Link>
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              placeholder="Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
            <Input
              placeholder="MetaDescription"
              value={metaDescription}
              onChange={(event) => setMetaDescription(event.target.value)}
            />
            <div className="sm:col-span-2">
              <Input
                placeholder="Description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4"
            />
            IsActive
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex gap-3">
            <Button type="submit" disabled={saving} className="bg-lime-600 hover:bg-lime-700">
              {saving ? "Zapisywanie..." : "Utwórz produkt"}
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}