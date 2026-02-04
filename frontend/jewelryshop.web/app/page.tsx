"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type ProductListItemResponse = {
  id: string;
  name: string;
  slug: string;
  description: string | null;

  minPrice: number;
  maxPrice: number;
  totalQuantity: number;

  variantsCount: number;
  hasVariants: boolean;

  mainImageUrl: string | null;
};

type PagedResponse<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
};

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
const fmt = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });

export default function Home() {
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [data, setData] = useState<PagedResponse<ProductListItemResponse> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const url = useMemo(() => {
    if (!baseUrl) return null;
    return `${baseUrl}/api/products?page=${page}&pageSize=${pageSize}`;
  }, [page]);

  useEffect(() => {
    if (!url) {
      setError("Brak NEXT_PUBLIC_API_BASE_URL w .env.local");
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`API ${res.status}: ${text}`);
        }

        const json = (await res.json()) as PagedResponse<ProductListItemResponse>;
        if (!cancelled) setData(json);
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: "0 16px", fontFamily: "system-ui" }}>
      <h1 style={{ marginBottom: 6 }}>JewelryShop – Products</h1>
      <div style={{ opacity: 0.75, marginBottom: 18 }}>
        Lista produktów z paginacją i przejściem do szczegółów po slug.
      </div>
 <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
        <Link href="/cart" style={{ textDecoration: "none", color: "#0b5" }}>
          Przejdź do koszyka →
        </Link>
        <Link href="/admin/products" style={{ textDecoration: "none", color: "#05b" }}>
          Admin: produkty →
        </Link>
        <Link href="/admin/variants" style={{ textDecoration: "none", color: "#05b" }}>
          Admin: warianty →
        </Link>
      </div>
      <div style={{ margin: "12px 0 20px", padding: 12, border: "1px solid #ddd", borderRadius: 10 }}>
        <div><b>API:</b> {baseUrl ?? "(brak env)"} </div>
        <div><b>URL:</b> {url ?? "(brak)"} </div>
      </div>

      {loading && <p>Ładuję…</p>}

      {error && (
        <div style={{ padding: 12, border: "1px solid #f99", borderRadius: 10 }}>
          <b>Błąd:</b> {error}
          <div style={{ marginTop: 8 }}>
            Sprawdź:
            <ul>
              <li>czy backend chodzi na <b>http://localhost:5059</b></li>
              <li>czy masz CORS w Program.cs</li>
              <li>czy .env.local ma <b>NEXT_PUBLIC_API_BASE_URL=http://localhost:5059</b> i zrobiłaś restart <b>npm run dev</b></li>
            </ul>
          </div>
        </div>
      )}

      {data && (
        <>
          <div style={{ margin: "6px 0 16px", fontSize: 16 }}>
            Strona <b>{data.page}</b> / {data.totalPages} (items: {data.totalItems})
          </div>

          <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 14 }}>
            {data.items.map((p) => {
              const priceLabel =
                p.hasVariants && p.minPrice !== p.maxPrice
                  ? `od ${fmt.format(p.minPrice)}`
                  : fmt.format(p.minPrice);

              return (
                <li
                  key={p.id}
                  style={{
                    border: "1px solid #ddd",
                    borderRadius: 14,
                    padding: 14,
                    display: "flex",
                    gap: 14,
                    alignItems: "stretch",
                  }}
                >
                  <div style={{ width: 96, height: 96, flex: "0 0 auto" }}>
                    {p.mainImageUrl ? (
                      <img
                        src={p.mainImageUrl}
                        alt={p.name}
                        style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 12, border: "1px solid #eee" }}
                      />
                    ) : (
                      <div style={{ width: 96, height: 96, background: "#eee", borderRadius: 12 }} />
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 2 }}>
                      <Link href={`/products/${p.slug}`} style={{ color: "inherit", textDecoration: "none" }}>
                        {p.name}
                      </Link>
                    </div>
                    <div style={{ opacity: 0.7, marginBottom: 8 }}>{p.slug}</div>
                    {p.description && <div style={{ marginTop: 6 }}>{p.description}</div>}
                  </div>

                  <div style={{ textAlign: "right", minWidth: 180 }}>
                    <div style={{ fontSize: 18, fontWeight: 800 }}>{priceLabel}</div>
                    <div style={{ opacity: 0.7 }}>qty: {p.totalQuantity}</div>
                    {p.hasVariants && <div style={{ opacity: 0.7 }}>warianty: {p.variantsCount}</div>}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* PAGINACJA NA DOLE */}
          <div style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "center", margin: "20px 0 6px" }}>
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={!data.hasPrevious}>
              ◀ Prev
            </button>

            <div>
              Strona <b>{data.page}</b> / {data.totalPages}
            </div>

            <button onClick={() => setPage((p) => p + 1)} disabled={!data.hasNext}>
              Next ▶
            </button>
          </div>
        </>
      )}
    </main>
  );
}
