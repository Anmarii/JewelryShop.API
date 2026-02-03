"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type ProductVariantResponse = {
  id: string;
  sku: string;
  price: number;
  size: string | null;
  material: string | null;
  color: string | null;
  quantity: number;
};

type ProductDetailsResponse = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  mainImageUrl: string | null;
  imageUrls: string[];
  variants: ProductVariantResponse[];
  price: number;     // default variant price
  quantity: number;  // default variant qty
};

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
const fmt = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });

export default function ProductDetailsPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [data, setData] = useState<ProductDetailsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const url = useMemo(() => {
    if (!baseUrl || !slug) return null;
    return `${baseUrl}/api/products/${slug}`;
  }, [slug]);

  useEffect(() => {
    if (!url) {
      setError("Brak NEXT_PUBLIC_API_BASE_URL lub slug.");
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

        const json = (await res.json()) as ProductDetailsResponse;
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

  const variantsCount = data?.variants?.length ?? 0;
  const showVariants = variantsCount > 1;

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: "0 16px", fontFamily: "system-ui" }}>
      <div style={{ marginBottom: 16 }}>
        <Link href="/" style={{ textDecoration: "none" }}>
          ← Wróć do listy
        </Link>
      </div>

      {loading && <p>Ładuję…</p>}

      {error && (
        <div style={{ padding: 12, border: "1px solid #f99", borderRadius: 10 }}>
          <b>Błąd:</b> {error}
        </div>
      )}

      {data && (
        <>
          <h1 style={{ marginBottom: 8 }}>{data.name}</h1>
          <div style={{ opacity: 0.7, marginBottom: 16 }}>{data.slug}</div>

          <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            {data.mainImageUrl ? (
              <img
                src={data.mainImageUrl}
                alt={data.name}
                style={{ width: 280, height: 280, objectFit: "cover", borderRadius: 14, border: "1px solid #ddd" }}
              />
            ) : (
              <div style={{ width: 280, height: 280, background: "#eee", borderRadius: 14 }} />
            )}

            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, marginBottom: 8 }}>
                <b>{fmt.format(data.price)}</b> • qty (default): {data.quantity}
              </div>

              <div style={{ opacity: 0.7, marginBottom: 12 }}>
                Status: {data.isActive ? "Active" : "Inactive"}
              </div>

              {data.description && (
                <div style={{ padding: 12, border: "1px solid #ddd", borderRadius: 12 }}>
                  {data.description}
                </div>
              )}

              {showVariants ? (
                <>
                  <h3 style={{ marginTop: 18, marginBottom: 10 }}>Warianty</h3>
                  <div style={{ display: "grid", gap: 10 }}>
                    {data.variants.map((v) => (
                      <div key={v.id} style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                          <div style={{ fontWeight: 800 }}>SKU: {v.sku}</div>
                          <div>
                            <b>{fmt.format(v.price)}</b> • qty: {v.quantity}
                          </div>
                        </div>

                        {(v.size || v.material || v.color) && (
                          <div style={{ opacity: 0.75, marginTop: 6 }}>
                            Size: {v.size ?? "-"} • Material: {v.material ?? "-"} • Color: {v.color ?? "-"}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ marginTop: 18, opacity: 0.75 }}>
                  {variantsCount === 1 ? "Produkt ma 1 wariant (domyślny)." : "Produkt nie ma dodatkowych wariantów."}
                </div>
              )}

              {data.imageUrls?.length > 0 && (
                <>
                  <h3 style={{ marginTop: 18 }}>Galeria</h3>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {data.imageUrls.map((u) => (
                      <img
                        key={u}
                        src={u}
                        alt="product image"
                        style={{ width: 120, height: 120, objectFit: "cover", borderRadius: 10, border: "1px solid #ddd" }}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
