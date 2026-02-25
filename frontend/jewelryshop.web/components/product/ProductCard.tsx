import Link from "next/link";

import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/format/money";
import type { ProductListItem } from "@/lib/api/products";

function getPriceLabel(p: ProductListItem) {
  if (typeof p.minPrice === "number" && typeof p.maxPrice === "number") {
    if (p.minPrice === p.maxPrice) return formatMoney(p.minPrice);
    return `${formatMoney(p.minPrice)} – ${formatMoney(p.maxPrice)}`;
  }

  if (typeof (p as any).price === "number") return formatMoney((p as any).price);

  return "—";
}

export function ProductCard({ product }: { product: ProductListItem }) {
  const href = `/products/${encodeURIComponent(product.slug)}`;

  const quantity =
    typeof product.totalQuantity === "number"
      ? product.totalQuantity
      : typeof (product as any).quantity === "number"
        ? (product as any).quantity
        : undefined;

  const inStock = typeof quantity === "number" ? quantity > 0 : true;

  return (
    <Card className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition hover:shadow-card">
      {/* mossy sheen overlay */}
      <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-50" />

      <Link href={href} className="relative block">
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border bg-muted">
          {product.mainImageUrl ? (
            <img
              src={product.mainImageUrl}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
              Brak zdjęcia
            </div>
          )}

          {/* “jungle glow” na hover */}
          <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="absolute inset-0 bg-rain-sheen opacity-40" />
            <div className="absolute -inset-10 bg-white/20 blur-3xl" />
          </div>

          {/* Stock badge */}
          {typeof quantity === "number" && (
            <div className="absolute left-3 top-3">
              {inStock ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1 text-xs text-foreground backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  {quantity} dostępnych
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-xs text-foreground backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-destructive" />
                  Brak na stanie
                </span>
              )}
            </div>
          )}
        </div>
      </Link>

      <div className="relative flex flex-1 flex-col gap-2 px-1 pb-1">
        <div>
          <h3 className="text-base font-semibold text-foreground">{product.name}</h3>
          <p className="text-xs text-muted-foreground">{product.slug}</p>
        </div>

        {product.description && (
          <p className="text-sm text-muted-foreground line-clamp-3">{product.description}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <div className="flex flex-col">
            {/* Cena jako “sunlight gold” */}
            <span className="text-sm font-semibold text-gold">{getPriceLabel(product)}</span>

            {/* Jeżeli quantity undefined, nie pokazujemy nic (nie zgadujemy stocku) */}
            {typeof quantity === "number" && !inStock && (
              <span className="text-xs text-muted-foreground">Zobacz podobne warianty</span>
            )}
          </div>

          <Link
            href={href}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground shadow-soft transition hover:opacity-95"
          >
            Zobacz <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </Card>
  );
}