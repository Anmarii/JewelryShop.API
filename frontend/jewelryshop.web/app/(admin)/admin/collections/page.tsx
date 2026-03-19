"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getAdminCollections, type AdminCollectionListItemDto } from "@/lib/api/adminCollections";

export default function AdminCollectionsPage() {
  const [items, setItems] = useState<AdminCollectionListItemDto[] | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setPage(1);
      setSearchTerm(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  useEffect(() => {
    const isActive =
      isActiveFilter === "true" ? true : isActiveFilter === "false" ? false : undefined;

    getAdminCollections(page, pageSize, searchTerm || undefined, isActive)
      .then((response) => {
        setItems(response.items ?? []);
        setTotalItems(response.totalItems ?? 0);
      })
      .catch(() => setItems([]));
  }, [isActiveFilter, page, searchTerm]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / pageSize)), [totalItems]);

  if (items === null) return <Card>Ładowanie kolekcji...</Card>;

  return (
    <section className="space-y-4">
      <Card>
        <h1 className="text-3xl font-bold">Kolekcje (admin)</h1>
        <p className="mt-1 text-sm text-zinc-600">Edycja wszystkich najważniejszych pól encji Collection.</p>

        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_220px]">
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Szukaj kolekcji..."
          />
          <select
            className="h-10 rounded-md border border-input bg-white px-3 text-sm text-zinc-700"
            value={isActiveFilter}
            onChange={(e) => {
              setIsActiveFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Status: wszystkie</option>
            <option value="true">Tylko aktywne</option>
            <option value="false">Tylko nieaktywne</option>
          </select>
        </div>
      </Card>

      {items.length === 0 ? (
        <Card>Brak kolekcji dla wybranych filtrów.</Card>
      ) : (
        <>
          {items.map((item) => (
            <Card key={item.id} className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="font-semibold">{item.name}</p>
                <p className="text-sm text-zinc-700">Slug: {item.slug}</p>
                <p className="text-sm text-zinc-700">Sortowanie: {item.sortOrder}</p>
                <p className="text-sm text-zinc-700">Status: {item.isActive ? "Aktywna" : "Nieaktywna"}</p>
              </div>
              <Link href={`/admin/collections/${item.id}`} className="font-medium text-lime-700">
                Edytuj
              </Link>
            </Card>
          ))}

          <Card className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-600">
                Strona {page} / {totalPages} • Łącznie kolekcji: {totalItems}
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
        </>
      )}
    </section>
  );
}