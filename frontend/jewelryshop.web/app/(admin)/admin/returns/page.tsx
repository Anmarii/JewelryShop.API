"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getAdminReturns } from "@/features/returns/api";
import type { ReturnRequestListItemDto } from "@/features/returns/types";
import { formatMoney } from "@/lib/format/money";

export default function AdminReturnsPage() {
  const [items, setItems] = useState<ReturnRequestListItemDto[] | null>(null);
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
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
    getAdminReturns(page, pageSize, status || undefined, searchTerm || undefined)
      .then((r) => {
        setItems(r.items ?? []);
        setTotalItems(r.totalItems ?? 0);
      })
      .catch(() => setItems([]));
  }, [page, searchTerm, status]);

  if (items === null) return <Card>Ładowanie zwrotów...</Card>;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return (
    <section className="space-y-4">
      <Card>
        <h1 className="text-3xl font-bold">Zwroty (admin)</h1>
        <p className="mt-1 text-sm text-zinc-600">Wyszukuj po numerze RMA, numerze zamówienia, imieniu i nazwisku lub emailu klienta.</p>

        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_220px]">
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Szukaj zwrotu..."
          />
          <select
            className="h-10 rounded-md border border-input bg-white px-3 text-sm text-zinc-700"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Wszystkie statusy</option>
            <option value="Requested">Requested</option>
            <option value="Approved">Approved</option>
            <option value="InTransit">InTransit</option>
            <option value="Received">Received</option>
            <option value="Inspected">Inspected</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </Card>

      {items.length === 0 ? (
        <Card>Brak zwrotów dla wybranych filtrów.</Card>
      ) : (
        <>
          {items.map((it) => (
            <Card key={it.id} className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="font-semibold">{it.rmaNumber}</p>
                <p className="text-sm text-zinc-700">Klient: {it.customerName || "-"} ({it.customerEmail || "-"})</p>
                <p className="text-sm text-zinc-700">
                  Status: {it.status} / Refund: {it.refundStatus}
                </p>
                <p className="text-sm text-zinc-700">
                  Kwota zwrotu: {formatMoney(it.finalRefundAmount ?? it.estimatedRefundAmount)} • Ilość artykułów: {it.totalItemsQuantity}
                </p>
              </div>
              <Link href={`/admin/returns/${it.id}`} className="font-medium text-lime-700">
                Otwórz
              </Link>
            </Card>
          ))}

          <Card className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-600">
                Strona {page} / {totalPages} • Łącznie zwrotów: {totalItems}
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