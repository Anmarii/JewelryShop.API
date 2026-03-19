"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  getAdminCollectionById,
  updateAdminCollection,
  type CollectionDetailsDto,
  type UpdateCollectionPayload,
} from "@/lib/api/adminCollections";

const emptyPayload: UpdateCollectionPayload = {
  name: "",
  slug: "",
  description: "",
  heroTitle: "",
  heroSubtitle: "",
  heroImageUrl: "",
  heroPrimaryCtaLabel: "",
  heroPrimaryCtaUrl: "",
  heroSecondaryCtaLabel: "",
  heroSecondaryCtaUrl: "",
  introTitle: "",
  introText: "",
  seoTitle: "",
  seoDescription: "",
  isActive: true,
  sortOrder: 0,
};

function toPayload(dto: CollectionDetailsDto): UpdateCollectionPayload {
  return {
    name: dto.name || "",
    slug: dto.slug || "",
    description: dto.description || "",
    heroTitle: dto.heroTitle || "",
    heroSubtitle: dto.heroSubtitle || "",
    heroImageUrl: dto.heroImageUrl || "",
    heroPrimaryCtaLabel: dto.heroPrimaryCtaLabel || "",
    heroPrimaryCtaUrl: dto.heroPrimaryCtaUrl || "",
    heroSecondaryCtaLabel: dto.heroSecondaryCtaLabel || "",
    heroSecondaryCtaUrl: dto.heroSecondaryCtaUrl || "",
    introTitle: dto.introTitle || "",
    introText: dto.introText || "",
    seoTitle: dto.seoTitle || "",
    seoDescription: dto.seoDescription || "",
    isActive: dto.isActive,
    sortOrder: dto.sortOrder ?? 0,
  };
}

export default function AdminCollectionEditPage() {
  const params = useParams<{ id: string }>();
  const collectionId = params?.id;
  const [form, setForm] = useState<UpdateCollectionPayload>(emptyPayload);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!collectionId) return;

    getAdminCollectionById(collectionId)
      .then((dto) => setForm(toPayload(dto)))
      .finally(() => setLoading(false));
  }, [collectionId]);

  if (!collectionId) return <Card>Brak identyfikatora kolekcji.</Card>;
  if (loading) return <Card>Ładowanie kolekcji...</Card>;

  async function submit() {
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateAdminCollection(collectionId, form);
      setForm(toPayload(updated));
      setMessage("Zmiany w kolekcji zostały zapisane.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Nie udało się zapisać kolekcji.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4">
      <Card>
        <h1 className="text-3xl font-bold">Edycja kolekcji</h1>
      </Card>

      <Card className="space-y-3">
        <Input value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="Nazwa" />
        <Input value={form.slug || ""} onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))} placeholder="Slug" />
        <Input value={form.description || ""} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Opis" />
        <Input value={form.heroTitle || ""} onChange={(e) => setForm((prev) => ({ ...prev, heroTitle: e.target.value }))} placeholder="Hero title" />
        <Input value={form.heroSubtitle || ""} onChange={(e) => setForm((prev) => ({ ...prev, heroSubtitle: e.target.value }))} placeholder="Hero subtitle" />
        <Input value={form.heroImageUrl || ""} onChange={(e) => setForm((prev) => ({ ...prev, heroImageUrl: e.target.value }))} placeholder="Hero image URL" />
        <Input value={form.heroPrimaryCtaLabel || ""} onChange={(e) => setForm((prev) => ({ ...prev, heroPrimaryCtaLabel: e.target.value }))} placeholder="Hero primary CTA label" />
        <Input value={form.heroPrimaryCtaUrl || ""} onChange={(e) => setForm((prev) => ({ ...prev, heroPrimaryCtaUrl: e.target.value }))} placeholder="Hero primary CTA URL" />
        <Input value={form.heroSecondaryCtaLabel || ""} onChange={(e) => setForm((prev) => ({ ...prev, heroSecondaryCtaLabel: e.target.value }))} placeholder="Hero secondary CTA label" />
        <Input value={form.heroSecondaryCtaUrl || ""} onChange={(e) => setForm((prev) => ({ ...prev, heroSecondaryCtaUrl: e.target.value }))} placeholder="Hero secondary CTA URL" />
        <Input value={form.introTitle || ""} onChange={(e) => setForm((prev) => ({ ...prev, introTitle: e.target.value }))} placeholder="Intro title" />
        <Input value={form.introText || ""} onChange={(e) => setForm((prev) => ({ ...prev, introText: e.target.value }))} placeholder="Intro text" />
        <Input value={form.seoTitle || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))} placeholder="SEO title" />
        <Input value={form.seoDescription || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoDescription: e.target.value }))} placeholder="SEO description" />

        <div className="grid gap-3 md:grid-cols-2">
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
            />
            Aktywna
          </label>

          <Input
            type="number"
            value={form.sortOrder}
            onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) || 0 }))}
            placeholder="Sort order"
          />
        </div>

        <div className="pt-2">
          <Button onClick={submit} disabled={saving}>
            {saving ? "Zapisywanie..." : "Zapisz zmiany"}
          </Button>
        </div>

        {message ? <p className="text-sm text-zinc-700">{message}</p> : null}
      </Card>
    </section>
  );
}