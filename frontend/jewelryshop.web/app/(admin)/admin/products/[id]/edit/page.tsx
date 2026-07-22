"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getAdminProductById,
  updateAdminProduct,
  type ProductDetails,
  type UpdateProductRequest,
} from "@/features/catalog/api";

export default function AdminProductEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = params?.id;
  const [product, setProduct] = useState<ProductDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState<UpdateProductRequest>({
    name: "",
    nameDe: "",
    description: "",
    descriptionDe: "",
    metaDescription: "",
    metaDescriptionDe: "",
    isActive: false,
  });

  useEffect(() => {
    if (!productId) return;
    getAdminProductById(productId)
      .then((dto) => {
        setProduct(dto);
        setForm({
          name: dto.name,
          nameDe: dto.nameDe ?? "",
          description: dto.description ?? "",
          descriptionDe: dto.descriptionDe ?? "",
          metaDescription: dto.metaDescription ?? "",
          metaDescriptionDe: dto.metaDescriptionDe ?? "",
          isActive: dto.isActive,
        });
      })
      .finally(() => setLoading(false));
  }, [productId]);

  const completeness = useMemo(() => {
    const hasVariant = (product?.variants.length ?? 0) > 0;
    const hasMainImage = !!product?.mainImageUrl || (product?.imageUrls?.length ?? 0) > 0;
    const hasDescription = !!form.description?.trim();
    const canActivate = hasVariant && hasMainImage && hasDescription;
    return { hasVariant, hasMainImage, hasDescription, canActivate };
  }, [form.description, product]);

  if (!productId) return <Card>Brak identyfikatora produktu.</Card>;
  if (loading) return <Card>Ładowanie...</Card>;
  if (!product) return <Card>Nie znaleziono produktu.</Card>;

  async function save() {
    setSaving(true);
    setMessage(null);

    const payload: UpdateProductRequest = {
      ...form,
      isActive: completeness.canActivate ? form.isActive : false,
    };

    try {
      const updated = await updateAdminProduct(productId, payload);
      setProduct(updated);
      setForm({
        name: updated.name,
        nameDe: updated.nameDe ?? "",
        description: updated.description ?? "",
        descriptionDe: updated.descriptionDe ?? "",
        metaDescription: updated.metaDescription ?? "",
        metaDescriptionDe: updated.metaDescriptionDe ?? "",
        isActive: updated.isActive,
      });
      setMessage("Produkt został zapisany.");
      router.refresh();
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : "Nie udało się zapisać produktu.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold text-zinc-900">Edytuj produkt</h2>
          <Link href={`/admin/products/${productId}`} className="text-sm font-medium text-lime-700 hover:text-lime-800">
            ← Wróć do szczegółów
          </Link>
        </div>
      </Card>

      <Card className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-zinc-900">Dane produktu</h3>
         <Input value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="Nazwa produktu (PL)" />
        <Input value={form.nameDe ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, nameDe: e.target.value }))} placeholder="Nazwa produktu (DE)" />
        <Input value={form.description ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Opis (PL)" />
        <Input value={form.descriptionDe ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, descriptionDe: e.target.value }))} placeholder="Opis (DE)" />
        <Input value={form.metaDescription ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, metaDescription: e.target.value }))} placeholder="Meta description (PL)" />
        <Input value={form.metaDescriptionDe ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, metaDescriptionDe: e.target.value }))} placeholder="Meta description (DE)" />

        <label className="flex items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={form.isActive}
            disabled={!completeness.canActivate}
            onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
          />
          IsActive
        </label>

        {!completeness.canActivate && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Aby aktywować produkt, uzupełnij: opis, minimum 1 wariant oraz zdjęcie główne.
          </p>
        )}

        <div className="pt-2">
          <Button onClick={save} disabled={saving}>
            {saving ? "Zapisywanie..." : "Zapisz"}
          </Button>
        </div>
        {message && <p className="text-sm text-zinc-700">{message}</p>}
      </Card>
    </section>
  );
}